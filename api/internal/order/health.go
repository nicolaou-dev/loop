package order

import (
	"context"

	"connectrpc.com/connect"
	orderv1 "github.com/loopmart/loopmart/api/gen/order/v1"
)

func (o *OrderService) Health(
	ctx context.Context,
	req *connect.Request[orderv1.HealthRequest],
) (*connect.Response[orderv1.HealthResponse], error) {
	return connect.NewResponse(&orderv1.HealthResponse{
		Status: "ok",
	}), nil
}
