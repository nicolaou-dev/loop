package checkout

import (
	"context"
	"fmt"
	"log"

	"connectrpc.com/connect"
	"github.com/google/uuid"
	cartv1 "github.com/loopmart/loopmart/api/gen/cart/v1"
	checkoutv1 "github.com/loopmart/loopmart/api/gen/checkout/v1"
	"github.com/loopmart/loopmart/api/internal/shared/db"
	"github.com/stripe/stripe-go/v82"
)

func (cs *CheckoutService) CompleteCheckout(
	ctx context.Context,
	req *connect.Request[checkoutv1.CompleteCheckoutRequest],
) (*connect.Response[checkoutv1.CompleteCheckoutResponse], error) {

	id, err := uuid.Parse(req.Msg.CheckoutId)
	if err != nil {
		return nil, connect.NewError(connect.CodeInvalidArgument,
			fmt.Errorf("invalid checkout_id"))
	}

	chk, err := cs.queries.GetCheckoutSessionByID(ctx, id)
	if err != nil {
		return nil, connect.NewError(connect.CodeNotFound, err)
	}

	// Check if already completed
	if chk.Status == "complete" {
		return connect.NewResponse(&checkoutv1.CompleteCheckoutResponse{
			Success: true,
			Message: "Checkout already completed",
		}), nil
	}

	// Only allow completion from pending status
	if chk.Status != "pending" {
		return nil, connect.NewError(connect.CodeFailedPrecondition,
			fmt.Errorf("checkout status is %s, cannot complete", chk.Status))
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
			fmt.Errorf("payment intent in state %s, can't complete", s))
	}

	// Update checkout status to complete
	if _, err := cs.queries.UpdateCheckoutSessionStatus(ctx, db.UpdateCheckoutSessionStatusParams{
		ID:     id,
		Status: "complete",
	}); err != nil {
		return nil, connect.NewError(connect.CodeInternal,
			fmt.Errorf("failed to update checkout status: %w", err))
	}

	log.Printf("[checkout:%s] marked as complete", chk.ID)

	// Create response and copy cookie deletion headers if cart exists
	resp := connect.NewResponse(&checkoutv1.CompleteCheckoutResponse{
		Success: true,
		Message: "Checkout completed successfully",
	})

	// Delete cart and copy cookie deletion headers to response
	if chk.CartID != nil {
		deleteResp, err := cs.cartService.DeleteCart(ctx,
			connect.NewRequest(&cartv1.DeleteCartRequest{
				ShopId: chk.ShopID, CartId: *chk.CartID,
			}))
		if err == nil {
			// Copy Set-Cookie headers from delete response to complete response
			for _, cookie := range deleteResp.Header().Values("Set-Cookie") {
				resp.Header().Add("Set-Cookie", cookie)
			}
			log.Printf("[checkout:%s] cart %s deleted", chk.ID, *chk.CartID)
		}
	}

	return resp, nil
}