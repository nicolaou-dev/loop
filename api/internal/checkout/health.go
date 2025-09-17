package checkout

import (
	"context"

	"connectrpc.com/connect"
	checkoutv1 "github.com/loopmart/loopmart/api/gen/checkout/v1"
)

func (cs *CheckoutService) Health(
	ctx context.Context,
	req *connect.Request[checkoutv1.HealthRequest],
) (*connect.Response[checkoutv1.HealthResponse], error) {
	return connect.NewResponse(&checkoutv1.HealthResponse{
		Status: "ok",
	}), nil
}
