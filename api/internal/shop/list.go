package shop

import (
	"context"

	"connectrpc.com/connect"
	shopv1 "github.com/loopmart/loopmart/api/gen/shop/v1"
)

func (s *ShopService) List(
	ctx context.Context,
	req *connect.Request[shopv1.ListRequest],
) (*connect.Response[shopv1.ListResponse], error) {
	shops, err := s.q.ListShops(ctx)
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, err)
	}
	
	protoShops := make([]*shopv1.Shop, 0, len(shops))
	for _, shop := range shops {
		protoShops = append(protoShops, mapListShopRowToProto(&shop))
	}
	
	return connect.NewResponse(&shopv1.ListResponse{
		Shops: protoShops,
	}), nil
}