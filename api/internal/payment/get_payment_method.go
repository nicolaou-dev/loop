package payment

import (
	"context"
	"fmt"

	"connectrpc.com/connect"
	paymentv1 "github.com/loopmart/loopmart/api/gen/payment/v1"
)

func (s *PaymentService) GetPaymentMethod(
	ctx context.Context,
	req *connect.Request[paymentv1.GetPaymentMethodRequest],
) (*connect.Response[paymentv1.GetPaymentMethodResponse], error) {
	// Retrieve payment method from Stripe
	pm, err := s.stripeClient.V1PaymentMethods.Retrieve(ctx, req.Msg.PaymentMethodId, nil)
	if err != nil {
		return nil, connect.NewError(connect.CodeNotFound, fmt.Errorf("payment method not found: %w", err))
	}

	if pm.Card == nil {
		return nil, connect.NewError(connect.CodeInvalidArgument, fmt.Errorf("payment method is not a card"))
	}

	paymentMethod := &paymentv1.PaymentMethod{
		Id:       pm.ID,
		Type:     "card",
		Last4:    pm.Card.Last4,
		Brand:    string(pm.Card.Brand),
		ExpMonth: int32(pm.Card.ExpMonth),
		ExpYear:  int32(pm.Card.ExpYear),
	}
	
	if pm.Card.Funding != "" {
		funding := string(pm.Card.Funding)
		paymentMethod.Funding = &funding
	}

	return connect.NewResponse(&paymentv1.GetPaymentMethodResponse{
		PaymentMethod: paymentMethod,
	}), nil
}