package shop

import (
	"context"

	"connectrpc.com/connect"
	"github.com/google/uuid"
	shopv1 "github.com/loopmart/loopmart/api/gen/shop/v1"
)

func (s *ShopService) GetById(
	ctx context.Context,
	req *connect.Request[shopv1.GetByIdRequest],
) (*connect.Response[shopv1.GetByIdResponse], error) {
	shopID, err := uuid.Parse(req.Msg.Id)
	if err != nil {
		return nil, connect.NewError(connect.CodeInvalidArgument, err)
	}

	shop, err := s.q.GetShopByID(ctx, shopID)
	if err != nil {
		return nil, connect.NewError(connect.CodeNotFound, err)
	}
	
	return connect.NewResponse(&shopv1.GetByIdResponse{
		Shop: mapGetShopByIDRowToProto(&shop),
	}), nil
}