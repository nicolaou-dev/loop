package product

import (
	"context"

	"connectrpc.com/connect"
	productv1 "github.com/loopmart/loopmart/api/gen/product/v1"
)

func (ps *ProductService) Health(
	ctx context.Context,
	req *connect.Request[productv1.HealthRequest],
) (*connect.Response[productv1.HealthResponse], error) {
	response := &productv1.HealthResponse{
		Status: "ok",
	}
	return connect.NewResponse(response), nil
}
