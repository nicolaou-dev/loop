package cart

import (
	"context"

	"connectrpc.com/connect"
	cartv1 "github.com/loopmart/loopmart/api/gen/cart/v1"
)

func (c *CartService) HealthCheck(
	ctx context.Context,
	_ *connect.Request[cartv1.HealthCheckRequest],
) (*connect.Response[cartv1.HealthCheckResponse], error) {
	// Check Redis connectivity
	if err := c.rdb.Ping(ctx).Err(); err != nil {
		return nil, connect.NewError(connect.CodeUnavailable, err)
	}

	return connect.NewResponse(&cartv1.HealthCheckResponse{
		Status: "healthy",
	}), nil
}
