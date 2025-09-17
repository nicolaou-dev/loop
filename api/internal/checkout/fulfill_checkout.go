package checkout

import (
	"context"
	"fmt"
	"log"

	"connectrpc.com/connect"
	"github.com/google/uuid"
	checkoutv1 "github.com/loopmart/loopmart/api/gen/checkout/v1"
	orderv1 "github.com/loopmart/loopmart/api/gen/order/v1"
	"github.com/loopmart/loopmart/api/internal/shared/utils"
	"github.com/stripe/stripe-go/v82"
)

func (cs *CheckoutService) FulfillCheckout(
	ctx context.Context,
	req *connect.Request[checkoutv1.FulfillCheckoutRequest],
) (*connect.Response[checkoutv1.FulfillCheckoutResponse], error) {

	id, err := uuid.Parse(req.Msg.CheckoutId)
	if err != nil {
		return nil, connect.NewError(connect.CodeInvalidArgument,
			fmt.Errorf("invalid checkout_id"))
	}

	chk, err := cs.queries.GetCheckoutSessionByID(ctx, id)
	if err != nil {
		return nil, connect.NewError(connect.CodeNotFound, err)
	}

	// Check if checkout is marked as complete
	if chk.Status != "complete" {
		return nil, connect.NewError(connect.CodeFailedPrecondition,
			fmt.Errorf("checkout status is %s, expected complete", chk.Status))
	}

	// Check if order already exists for this checkout
	existing, _ := cs.orderService.GetOrderByCheckoutID(ctx,
		connect.NewRequest(&orderv1.GetOrderByCheckoutIDRequest{
			CheckoutSessionId: id.String(),
		}))
	if existing != nil && existing.Msg.Order != nil {
		return connect.NewResponse(&checkoutv1.FulfillCheckoutResponse{
			Success: true,
			OrderId: existing.Msg.Order.Id,
			Message: "Order already created",
		}), nil
	}

	if chk.PaymentIntentID == nil {
		return nil, connect.NewError(connect.CodeInvalidArgument,
			fmt.Errorf("checkout has no payment-intent"))
	}

	/* ── verify PI state (defence-in-depth) ─────────────── */
	piParams := &stripe.PaymentIntentRetrieveParams{}
	piParams.SetStripeAccount(*chk.ConnectedAccountID)
	pi, err := cs.stripeClient.V1PaymentIntents.Retrieve(
		ctx, *chk.PaymentIntentID, piParams)
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, err)
	}
	if s := pi.Status; s != stripe.PaymentIntentStatusSucceeded &&
		s != stripe.PaymentIntentStatusRequiresCapture {
		return nil, connect.NewError(connect.CodeFailedPrecondition,
			fmt.Errorf("payment intent in state %s, can't fulfill", s))
	}

	/* ── load items & shop ───────── */
	items, err := cs.queries.GetCheckoutSessionItems(ctx, chk.ID)
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal,
			fmt.Errorf("get items: %w", err))
	}
	shop, err := cs.shopService.GetByID(ctx, chk.ShopID)
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal,
			fmt.Errorf("get shop: %w", err))
	}

	/* ── build order items ── */
	var orderItems []*orderv1.OrderItem
	for _, it := range items {
		
		// Convert JSON selected options to proto format
		var selectedOptions []*orderv1.SelectedOption
		if it.SelectedOptions != nil {
			protoOptions, err := utils.JSONToSelectedOptions(it.SelectedOptions)
			if err == nil {
				selectedOptions = make([]*orderv1.SelectedOption, len(protoOptions))
				for i, opt := range protoOptions {
					selectedOptions[i] = &orderv1.SelectedOption{
						Name:  opt.Name,
						Value: opt.Value,
					}
				}
			}
		}
		
		orderItems = append(orderItems, &orderv1.OrderItem{
			ProductId:        it.ProductID.String(),
			VariantId:        it.VariantID.String(),
			ProductName:      it.Name,
			SelectedOptions:  selectedOptions,
			Quantity:         it.Quantity,
			UnitPrice:        it.Price,
			TotalPrice:       it.TotalPrice,
			ImageUrl:         *it.ImageUrl,
		})
	}

	/* ── shipping address build ─────────────── */
	var ship *orderv1.Address
	if chk.ShippingAddressLine1 != nil {
		ship = &orderv1.Address{
			Line1:      *chk.ShippingAddressLine1,
			Line2:      getStringValue(chk.ShippingAddressLine2),
			City:       getStringValue(chk.ShippingAddressCity),
			PostalCode: getStringValue(chk.ShippingAddressPostalCode),
			Country:    getStringValue(chk.ShippingAddressCountry),
		}
	}

	/* ── order RPC ──────────────────────────────────────── */
	var userID string
	if chk.UserID != nil {
		userID = *chk.UserID
	}

	orderReq := &orderv1.CreateOrderRequest{
		ShopId:                chk.ShopID,
		ShopName:              shop.Name,
		ShopSlug:              shop.Slug,
		CheckoutSessionId:     chk.ID.String(),
		StripePaymentIntentId: *chk.PaymentIntentID,
		Customer: &orderv1.CustomerInfo{
			Email:           getStringValue(chk.Email),
			Name:            getStringValue(chk.Name),
			ShippingAddress: ship,
		},
		Items:    orderItems,
		Subtotal: chk.Subtotal,
		Total:    chk.Total,
		UserId:   userID,
		PaymentMethodId: chk.PaymentMethodID,
	}
	orderResp, err := cs.orderService.CreateOrder(ctx, connect.NewRequest(orderReq))
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, err)
	}

	log.Printf("[checkout:%s] order %s created", chk.ID, orderResp.Msg.Order.Id)

	return connect.NewResponse(&checkoutv1.FulfillCheckoutResponse{
		Success: true,
		OrderId: orderResp.Msg.Order.Id,
		Message: "Order created successfully",
	}), nil
}

