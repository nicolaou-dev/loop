package cart

import (
	"context"
	"fmt"

	"connectrpc.com/connect"
	cartv1 "github.com/loopmart/loopmart/api/gen/cart/v1"
	"github.com/loopmart/loopmart/api/internal/middleware"
)

func (c *CartService) DeleteCart(
	ctx context.Context,
	req *connect.Request[cartv1.DeleteCartRequest],
) (*connect.Response[cartv1.DeleteCartResponse], error) {

	shopID, cartID := req.Msg.ShopId, req.Msg.CartId

	if cartID == "" {
		return nil, connect.NewError(connect.CodeInvalidArgument, fmt.Errorf("cart_id is required"))
	}

	authCtx, _ := middleware.GetAuthContext(ctx)
	userID := ""
	if authCtx != nil && authCtx.User != nil {
		userID = authCtx.User.Id
	}

	if userID != "" {
		metaUser, _ := c.rdb.HGet(ctx, cartMetaKey(shopID, cartID), "user_id").Result()
		if metaUser != "" && metaUser != userID {
			return nil, connect.NewError(connect.CodePermissionDenied,
				fmt.Errorf("cart does not belong to user"))
		}
	}

	if err := c.deleteCartKeys(ctx, shopID, cartID, userID); err != nil {
		return nil, connect.NewError(connect.CodeInternal, err)
	}

	resp := connect.NewResponse(&cartv1.DeleteCartResponse{Deleted: true})
	deleteCookieForShop(shopID, resp.Header())
	return resp, nil
}
