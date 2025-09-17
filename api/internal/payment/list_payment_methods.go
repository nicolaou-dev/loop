package payment

import (
	"context"
	"fmt"

	"connectrpc.com/connect"
	paymentv1 "github.com/loopmart/loopmart/api/gen/payment/v1"
	"github.com/loopmart/loopmart/api/internal/middleware"
	"github.com/stripe/stripe-go/v82"
)

func (s *PaymentService) ListUserPaymentMethods(
	ctx context.Context,
	req *connect.Request[paymentv1.ListUserPaymentMethodsRequest],
) (*connect.Response[paymentv1.ListUserPaymentMethodsResponse], error) {
	authCtx, err := middleware.GetAuthContext(ctx)
	if err != nil {
		return nil, connect.NewError(connect.CodeUnauthenticated, err)
	}

	if authCtx.User.StripeCustomerId == "" {
		// User has no Stripe customer ID, return empty list
		return nil, connect.NewError(connect.CodeNotFound, fmt.Errorf("user has no Stripe customer ID"))
	}

	// List payment methods from Stripe
	params := &stripe.CustomerListPaymentMethodsParams{
		Customer: stripe.String(authCtx.User.StripeCustomerId),
		Type:     stripe.String(stripe.PaymentMethodTypeCard),
	}

	var paymentMethods []*paymentv1.PaymentMethod
	iter := s.stripeClient.V1Customers.ListPaymentMethods(ctx, params)
	for pm, err := range iter {
		if err != nil {
			return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to list payment methods: %w", err))
		}

		if pm.Card == nil {
			continue
		}

		paymentMethod := &paymentv1.PaymentMethod{
			Id:       pm.ID,
			Type:     "card",
			Last4:    pm.Card.Last4,
			Brand:    string(pm.Card.Brand),
			ExpMonth: int32(pm.Card.ExpMonth),
			ExpYear:  int32(pm.Card.ExpYear),
			IsDefault: authCtx.User.DefaultPaymentMethodId != nil && pm.ID == *authCtx.User.DefaultPaymentMethodId,
		}
		
		if pm.Card.Funding != "" {
			funding := string(pm.Card.Funding)
			paymentMethod.Funding = &funding
		}
		
		paymentMethods = append(paymentMethods, paymentMethod)
	}

	return connect.NewResponse(&paymentv1.ListUserPaymentMethodsResponse{
		PaymentMethods: paymentMethods,
	}), nil
}