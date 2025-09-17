package cart

import (
	"context"
	"fmt"

	"connectrpc.com/connect"
	cartv1 "github.com/loopmart/loopmart/api/gen/cart/v1"
)

func (c *CartService) GetCart(
	ctx context.Context,
	req *connect.Request[cartv1.GetCartRequest],
) (*connect.Response[cartv1.GetCartResponse], error) {

	shopID, cartIDIn := req.Msg.ShopId, req.Msg.CartId

	shop, err := c.ss.GetByID(ctx, shopID)
	if err != nil {
		return nil, connect.NewError(connect.CodeNotFound, err)
	}

	currentCartID := c.resolveCartID(ctx, shopID, req)
	if currentCartID == "" { // nothing
		return connect.NewResponse(emptyCartResponse(shop)), nil
	}

	// Cheap existence check to avoid hitting loadCart if missing
	hashKey := cartHashKey(shopID, currentCartID)
	if exist := c.rdb.Exists(ctx, hashKey).Val(); exist == 0 {
		if cartIDIn != "" { // client passed a cart that does not exist
			return nil, connect.NewError(connect.CodeNotFound,
				fmt.Errorf("cart not found"))
		}
		return connect.NewResponse(emptyCartResponse(shop)), nil
	}

	// Extend TTL so active shopper keeps cart alive
	c.rdb.Expire(ctx, hashKey, cartTTL)
	c.rdb.Expire(ctx, cartMetaKey(shopID, currentCartID), cartTTL)

	// Load hydrated cart proto
	cart, err := c.loadCart(ctx, shopID, currentCartID)
	if err != nil {
		return connect.NewResponse(emptyCartResponse(shop)), nil
	}

	return connect.NewResponse(&cartv1.GetCartResponse{Cart: cart}), nil
}
