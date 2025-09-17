package checkout

import (
	"context"
	"fmt"

	"connectrpc.com/connect"
	"github.com/google/uuid"
	checkoutv1 "github.com/loopmart/loopmart/api/gen/checkout/v1"
	"github.com/stripe/stripe-go/v82"
)

func (cs *CheckoutService) CreateSetupIntent(
	ctx context.Context,
	req *connect.Request[checkoutv1.CreateSetupIntentRequest],
) (*connect.Response[checkoutv1.CreateSetupIntentResponse], error) {

	checkoutSessionID, err := uuid.Parse(req.Msg.CheckoutId)
	if err != nil {
		return nil, connect.NewError(connect.CodeInvalidArgument,
			fmt.Errorf("invalid checkout ID: %w", err))
	}

	setupIntentParams := &stripe.SetupIntentCreateParams{
		Usage:              stripe.String("off_session"),
		PaymentMethodTypes: stripe.StringSlice([]string{"card"}),
		Metadata: map[string]string{
			"checkout_session_id": checkoutSessionID.String(),
		},
	}
	setupIntentParams.SetIdempotencyKey(checkoutSessionID.String())

	setupIntent, err := cs.stripeClient.V1SetupIntents.Create(ctx, setupIntentParams)
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to create setup intent: %w", err))
	}

	return connect.NewResponse(
		&checkoutv1.CreateSetupIntentResponse{
			SetupIntentClientSecret: setupIntent.ClientSecret,
		},
	), nil
}
