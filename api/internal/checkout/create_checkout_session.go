package checkout

import (
	"context"
	"fmt"

	"connectrpc.com/connect"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	cartv1 "github.com/loopmart/loopmart/api/gen/cart/v1"
	checkoutv1 "github.com/loopmart/loopmart/api/gen/checkout/v1"
	"github.com/loopmart/loopmart/api/internal/middleware"
	"github.com/loopmart/loopmart/api/internal/shared/db"
	"github.com/loopmart/loopmart/api/internal/shared/utils"
)

/* ───────────────────────── CreateCheckoutSession ───────────────────────── */

func (cs *CheckoutService) CreateCheckoutSession(
	ctx context.Context,
	req *connect.Request[checkoutv1.CreateCheckoutSessionRequest],
) (*connect.Response[checkoutv1.CreateCheckoutSessionResponse], error) {

	shopID, cartID := req.Msg.ShopId, req.Msg.CartId

	/* 1 ─ fetch cart snapshot from Cart-service */
	cartResp, err := cs.cartService.GetCart(ctx,
		connect.NewRequest(&cartv1.GetCartRequest{ShopId: shopID, CartId: cartID}))
	if err != nil {
		return nil, connect.NewError(connect.CodeNotFound, fmt.Errorf("cart not found: %w", err))
	}
	cart := cartResp.Msg.Cart
	if len(cart.Items) == 0 {
		return nil, connect.NewError(connect.CodeInvalidArgument, fmt.Errorf("cart is empty"))
	}

	/* 2 ─ auth (optional) + fetch user details */
	authCtx, _ := middleware.GetAuthContext(ctx)
	var userID *string
	var customerEmail, customerName, customerPhone *string

	if authCtx != nil && authCtx.User != nil {
		// User details are now already populated by the auth middleware
		user := authCtx.User
		userID = &user.Id
		
		if user.Email != "" {
			customerEmail = &user.Email
		}
		if user.Name != "" {
			customerName = &user.Name
		}
		if user.Phone != "" {
			customerPhone = &user.Phone
		}
	}

	/* 3 ─ shop lookup */
	shop, err := cs.shopService.GetByID(ctx, shopID)
	if err != nil {
		return nil, connect.NewError(connect.CodeNotFound, fmt.Errorf("shop not found: %w", err))
	}

	/* 4 ─ start tx + UPSERT checkout_session */
	tx, err := cs.pool.BeginTx(ctx, pgx.TxOptions{})
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, err)
	}
	defer tx.Rollback(ctx)

	q := cs.queries.WithTx(tx)

	subtotalCents := cart.Subtotal

	sess, err := q.UpsertCheckoutSession(ctx, db.UpsertCheckoutSessionParams{
		CartID:             &cartID,
		CartVersion:        cart.Version,
		UserID:             userID,
		ShopID:             shopID,
		Subtotal:           subtotalCents,
		Total:              subtotalCents, // add shipping / tax later
		ConnectedAccountID: &shop.ConnectAccountID,
		Email:              customerEmail,
		Name:               customerName,
		Phone:              customerPhone,
	})
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("upsert failed: %w", err))
	}

	/* 5 ─ snapshot items (ON CONFLICT DO NOTHING) */
	if err = q.CreateCheckoutSessionItemsBatch(ctx,
		buildItemRows(sess.ID, cart.Items)); err != nil {
		return nil, connect.NewError(connect.CodeInternal, err)
	}

	if err = tx.Commit(ctx); err != nil {
		return nil, connect.NewError(connect.CodeInternal, err)
	}

	/* 6 ─ respond */
	return connect.NewResponse(&checkoutv1.CreateCheckoutSessionResponse{
		CheckoutId: sess.ID.String(),
	}), nil
}

/* ───────────────────────── helpers ───────────────────────── */

func buildItemRows(
	checkoutSessionID uuid.UUID,
	cartItems []*cartv1.CartItem,
) db.CreateCheckoutSessionItemsBatchParams {

	productIDs := make([]uuid.UUID, 0, len(cartItems))
	variantIDs := make([]uuid.UUID, 0, len(cartItems))
	names := make([]string, 0, len(cartItems))
	quantities := make([]int32, 0, len(cartItems))
	unitPrices := make([]int64, 0, len(cartItems))
	totalPrices := make([]int64, 0, len(cartItems))
	imageURLs := make([]string, 0, len(cartItems))
	selectedOptions := make([][]byte, 0, len(cartItems))

	for _, it := range cartItems {
		productIDs = append(productIDs, uuid.MustParse(it.ProductId))
		variantIDs = append(variantIDs, uuid.MustParse(it.VariantId))
		names = append(names, it.ProductName)
		quantities = append(quantities, it.Quantity)
		unitPrices = append(unitPrices, it.UnitPrice)
		totalPrices = append(totalPrices, it.TotalPrice)
		imageURLs = append(imageURLs, it.ImageUrl)
		
		// Convert selected options to JSON
		optionsJSON, _ := utils.CartSelectedOptionsToJSON(it.SelectedOptions)
		selectedOptions = append(selectedOptions, optionsJSON)
	}

	return db.CreateCheckoutSessionItemsBatchParams{
		CheckoutSessionID: checkoutSessionID,
		ProductIds:        productIDs,
		VariantIds:        variantIDs,
		Names:             names,
		Quantities:        quantities,
		Prices:            unitPrices,
		TotalPrices:       totalPrices,
		ImageUrls:         imageURLs,
		SelectedOptions:   selectedOptions,
	}
}

