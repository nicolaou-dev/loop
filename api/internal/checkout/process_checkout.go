package checkout

import (
	"context"
	"fmt"

	"connectrpc.com/connect"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	addressv1 "github.com/loopmart/loopmart/api/gen/address/v1"
	checkoutv1 "github.com/loopmart/loopmart/api/gen/checkout/v1"
	userv1 "github.com/loopmart/loopmart/api/gen/user/v1"
	"github.com/loopmart/loopmart/api/internal/middleware"
	"github.com/loopmart/loopmart/api/internal/shared/db"
	"github.com/stripe/stripe-go/v82"
)

func (cs *CheckoutService) ProcessCheckout(
	ctx context.Context,
	req *connect.Request[checkoutv1.ProcessCheckoutRequest],
) (*connect.Response[checkoutv1.ProcessCheckoutResponse], error) {

	// ─────────────────────── parse & begin txn ───────────────────────
	checkoutID := uuid.MustParse(req.Msg.CheckoutId)

	tx, err := cs.pool.BeginTx(ctx, pgx.TxOptions{IsoLevel: pgx.Serializable})
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("begin tx: %w", err))
	}
	defer tx.Rollback(ctx)

	q := cs.queries.WithTx(tx)

	// Lock the session row so only one goroutine can process it
	chk, err := q.GetCheckoutSessionByID(ctx, checkoutID)
	if err != nil {
		return nil, connect.NewError(connect.CodeNotFound, err)
	}
	if chk.Status != "pending" {
		return nil, connect.NewError(connect.CodeFailedPrecondition, fmt.Errorf("checkout session already %s", chk.Status))
	}

	// If payment intent already exists, return it immediately
	if chk.PaymentIntentID != nil && *chk.PaymentIntentID != "" {
		piParams := &stripe.PaymentIntentRetrieveParams{}
		piParams.SetStripeAccount(*chk.ConnectedAccountID)
		existingPI, err := cs.stripeClient.V1PaymentIntents.Retrieve(ctx, *chk.PaymentIntentID, piParams)
		if err != nil {
			return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("get existing PI: %w", err))
		}
		return connect.NewResponse(&checkoutv1.ProcessCheckoutResponse{
			PaymentIntentClientSecret: existingPI.ClientSecret,
			ConnectedAccountId:        *chk.ConnectedAccountID,
		}), nil
	}

	// ───────────────────────── user lookup/create ─────────────────────────
	var user *userv1.User

	if chk.UserID == nil {
		// Guest checkout → call CreateUser which is idempotent and returns an
		// existing user if one already exists with the same e‑mail.
		userRes, err := cs.userService.CreateUser(ctx, connect.NewRequest(&userv1.CreateUserRequest{
			Email: req.Msg.Email,
			Name:  req.Msg.GetNewAddress().GetName(),
		}))
		if err != nil {
			return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("create user: %w", err))
		}
		user = userRes.Msg.User
		if _, err := q.UpdateCheckoutSessionUserID(ctx, db.UpdateCheckoutSessionUserIDParams{
			ID:     chk.ID,
			UserID: &user.Id,
		}); err != nil {
			return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("update session user_id: %w", err))
		}
	} else {
		// Get user directly using the user ID
		userReq := &userv1.GetUserRequest{
			UserId: chk.UserID,
		}
		userRes, err := cs.userService.GetUser(ctx, connect.NewRequest(userReq))
		if err != nil {
			return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("get user: %w", err))
		}
		user = userRes.Msg.User
	}

	authCtx := middleware.SetAuthContext(ctx, user)

	// ───────────────────────── resolve shipping ─────────────────────────
	addr, err := cs.resolveShipping(authCtx, user.Id, req)
	if err != nil {
		return nil, err
	}

	// ────────────────── persist contact + shipping ────────────────────
	if err := cs.saveContactAndShippingTx(ctx, q, chk.ID, req.Msg.Email, addr); err != nil {
		return nil, err
	}

	// ────────────────────── attach payment method ──────────────────────
	if req.Msg.SaveDetails {
		if _, err := cs.stripeClient.V1PaymentMethods.Attach(ctx, req.Msg.PaymentMethodId, &stripe.PaymentMethodAttachParams{
			Customer: stripe.String(user.StripeCustomerId),
		}); err != nil {
			return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("attach payment method: %w", err))
		}
	}

	// ─────────────────────── stripe payment intent ───────────────────────
	// Clone the payment method to the connected account
	clonedPM, err := cs.clonePaymentMethodUnattached(ctx, user.StripeCustomerId, req.Msg.PaymentMethodId, *chk.ConnectedAccountID)
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, err)
	}

	piParams := &stripe.PaymentIntentCreateParams{
		Amount:   stripe.Int64(chk.Total),
		Currency: stripe.String("eur"),
		Metadata: map[string]string{
			"checkout_session_id": chk.ID.String(),
		},
		PaymentMethod: stripe.String(clonedPM),
	}
	piParams.SetStripeAccount(*chk.ConnectedAccountID)
	piParams.SetIdempotencyKey(fmt.Sprintf("%s-%d", chk.ID.String(), chk.CartVersion))

	pi, err := cs.stripeClient.V1PaymentIntents.Create(ctx, piParams)
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("create PI: %w", err))
	}

	if _, err := q.UpdateCheckoutSessionPaymentIntent(ctx, db.UpdateCheckoutSessionPaymentIntentParams{
		ID: chk.ID, PaymentIntentID: &pi.ID,
	}); err != nil {
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("set PI ID: %w", err))
	}

	// Store the payment method ID
	if _, err := q.UpdateCheckoutSessionPaymentMethod(ctx, db.UpdateCheckoutSessionPaymentMethodParams{
		ID: chk.ID, PaymentMethodID: &req.Msg.PaymentMethodId,
	}); err != nil {
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("set payment method ID: %w", err))
	}

	// commit transaction ----------------------------------------------------
	if err := tx.Commit(ctx); err != nil {
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("commit: %w", err))
	}

	return connect.NewResponse(&checkoutv1.ProcessCheckoutResponse{
		PaymentIntentClientSecret: pi.ClientSecret,
		ConnectedAccountId:        *chk.ConnectedAccountID,
	}), nil

}

/* ───────────────────────── helpers ───────────────────────── */

// resolveShipping unchanged (still calls address service; GetAddress already
// verifies ownership)

// saveContactAndShippingTx is the same logic as before but operates on a
// sqlc queries handle bound to an open transaction so we stay atomic.
func (cs *CheckoutService) saveContactAndShippingTx(
	ctx context.Context,
	q *db.Queries,
	chkID uuid.UUID,
	email string,
	addr *addressv1.Address,
) error {
	if _, err := q.UpdateCheckoutSessionContact(ctx, db.UpdateCheckoutSessionContactParams{
		ID:    chkID,
		Email: &email,
		Name:  &addr.Name,
		Phone: &addr.Phone,
	}); err != nil {
		return connect.NewError(connect.CodeInternal, err)
	}
	if _, err := q.UpdateCheckoutSessionShipping(ctx, db.UpdateCheckoutSessionShippingParams{
		ID:                        chkID,
		ShippingAddressLine1:      &addr.Line1,
		ShippingAddressLine2:      &addr.Line2,
		ShippingAddressCity:       &addr.City,
		ShippingAddressPostalCode: &addr.PostalCode,
		ShippingAddressCountry:    &addr.Country,
		Name:                      &addr.Name,
		Phone:                     &addr.Phone,
	}); err != nil {
		return connect.NewError(connect.CodeInternal, err)
	}
	return nil
}

/* resolveShipping handles the one-of and returns a populated address or error */
func (cs *CheckoutService) resolveShipping(
	ctx context.Context,
	userID string,
	req *connect.Request[checkoutv1.ProcessCheckoutRequest],
) (*addressv1.Address, error) {

	switch v := req.Msg.AddressInfo.(type) {

	case *checkoutv1.ProcessCheckoutRequest_AddressId:
		// Use address service to get the address
		resp, err := cs.addressService.GetAddress(ctx, connect.NewRequest(&addressv1.GetAddressRequest{
			Id: v.AddressId,
		}))
		if err != nil {
			return nil, err
		}
		return resp.Msg.Address, nil

	case *checkoutv1.ProcessCheckoutRequest_NewAddress:
		addr := v.NewAddress
		if addr == nil {
			return nil, connect.NewError(connect.CodeInvalidArgument, fmt.Errorf("new_address empty"))
		}

		resp, err := cs.addressService.CreateAddress(ctx, connect.NewRequest(&addressv1.CreateAddressRequest{
			Name:       addr.Name,
			Line1:      addr.Line1,
			Line2:      addr.Line2,
			City:       addr.City,
			PostalCode: addr.PostalCode,
			Country:    addr.Country,
			Phone:      addr.Phone,
		}))

		if err != nil {
			return nil, err
		}

		return resp.Msg.Address, nil

	}
	return nil, connect.NewError(connect.CodeInvalidArgument, fmt.Errorf("address info required"))
}
