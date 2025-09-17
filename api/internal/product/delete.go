package product

import (
	"context"
	"errors"

	"connectrpc.com/connect"
	productv1 "github.com/loopmart/loopmart/api/gen/product/v1"
)

func (ps *ProductService) Delete(
	ctx context.Context,
	req *connect.Request[productv1.DeleteRequest],
) (*connect.Response[productv1.DeleteResponse], error) {
	return nil, connect.NewError(connect.CodeUnimplemented, errors.New("not implemented"))
}
