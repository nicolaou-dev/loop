package shop

import (
	"context"

	"connectrpc.com/connect"
	shopv1 "github.com/loopmart/loopmart/api/gen/shop/v1"
	"github.com/loopmart/loopmart/api/internal/middleware"
)

func (s *ShopService) ListUserShops(ctx context.Context, req *connect.Request[shopv1.ListUserShopsRequest]) (*connect.Response[shopv1.ListUserShopsResponse], error) {
	// Get user ID from auth context
	authCtx, err := middleware.GetAuthContext(ctx)
	if err != nil {
		return nil, connect.NewError(connect.CodeUnauthenticated, err)
	}

	// Query user's shops from database
	shops, err := s.q.ListShopsByOwner(ctx, authCtx.User.Id)
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, err)
	}

	// Map database results to protobuf messages
	protoShops := make([]*shopv1.Shop, len(shops))
	for i, shop := range shops {
		protoShops[i] = mapListShopsByOwnerRowToProto(shop)
	}

	return connect.NewResponse(&shopv1.ListUserShopsResponse{
		Shops: protoShops,
	}), nil
}