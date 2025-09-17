package shop

import (
	"context"

	"connectrpc.com/connect"
	shopv1 "github.com/loopmart/loopmart/api/gen/shop/v1"
)

func (s *ShopService) Health(
	ctx context.Context,
	req *connect.Request[shopv1.HealthRequest],
) (*connect.Response[shopv1.HealthResponse], error) {
	return connect.NewResponse(&shopv1.HealthResponse{
		Status: "ok",
	}), nil
}