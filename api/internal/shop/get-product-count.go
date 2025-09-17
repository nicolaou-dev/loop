package shop

import (
	"context"

	"connectrpc.com/connect"
	"github.com/google/uuid"
	shopv1 "github.com/loopmart/loopmart/api/gen/shop/v1"
)

func (s *ShopService) GetProductCount(
	ctx context.Context,
	req *connect.Request[shopv1.GetProductCountRequest],
) (*connect.Response[shopv1.GetProductCountResponse], error) {
	shopID, err := uuid.Parse(req.Msg.ShopId)
	if err != nil {
		return nil, connect.NewError(connect.CodeInvalidArgument, err)
	}

	count, err := s.q.GetProductCountByShop(ctx, shopID.String())
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, err)
	}

	return connect.NewResponse(&shopv1.GetProductCountResponse{
		Count: int32(count),
	}), nil
}