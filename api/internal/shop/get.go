package shop

import (
	"context"

	"connectrpc.com/connect"
	shopv1 "github.com/loopmart/loopmart/api/gen/shop/v1"
)

func (s *ShopService) Get(
	ctx context.Context,
	req *connect.Request[shopv1.GetRequest],
) (*connect.Response[shopv1.GetResponse], error) {
	shop, err := s.q.GetShopBySlug(ctx, req.Msg.Slug)
	if err != nil {
		return nil, connect.NewError(connect.CodeNotFound, err)
	}
	
	return connect.NewResponse(&shopv1.GetResponse{
		Shop: mapGetShopRowToProto(&shop),
	}), nil
}