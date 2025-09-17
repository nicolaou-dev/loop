package cart

import (
	"context"
	"fmt"
	"log"
	"time"

	"connectrpc.com/connect"
	"github.com/google/uuid"
	cartv1 "github.com/loopmart/loopmart/api/gen/cart/v1"
	"github.com/loopmart/loopmart/api/internal/middleware"
	"github.com/redis/go-redis/v9"
)

func (c *CartService) SetLineItem(
	ctx context.Context,
	req *connect.Request[cartv1.SetLineItemRequest],
) (*connect.Response[cartv1.SetLineItemResponse], error) {

	shopID, variantID, newQty := req.Msg.ShopId, req.Msg.VariantId, req.Msg.NewQty

	/* ── 1. shop check ─────────────────────────────────────── */
	shop, err := c.ss.GetByID(ctx, shopID)
	if err != nil {
		return nil, connect.NewError(connect.CodeNotFound, err)
	}

	/* ── 2. identity ───────────────────────────────────────── */
	authCtx, _ := middleware.GetAuthContext(ctx)
	userID := ""
	if authCtx != nil && authCtx.User != nil {
		userID = authCtx.User.Id
	}

	/* ── 3. discover / create cart ID ──────────────────────── */
	currentCartID := c.resolveCartID(ctx, shopID, req)

	createdNew := false
	if currentCartID == "" && newQty > 0 {
		currentCartID = uuid.NewString()
		createdNew = true
	} else if currentCartID == "" && newQty == 0 {
		return connect.NewResponse(emptySetLineItemResponse(shop)), nil
	}

	/* ── 4. keys & pipeline ───────────────────────────────── */
	hashKey := cartHashKey(shopID, currentCartID)
	metaKey := cartMetaKey(shopID, currentCartID)
	now := time.Now().Unix()

	pipe := c.rdb.TxPipeline()

	/* meta bootstrap / update */
	if createdNew {
		pipe.HSet(ctx, metaKey, map[string]any{
			"id":         currentCartID,
			"shop_id":    shopID,
			"shop_name":  shop.Name,
			"shop_slug":  shop.Slug,
			"user_id":    userID,
			"created_at": now,
			"updated_at": now,
			"version":    1,
		})
		if userID != "" {
			pipe.Set(ctx, userCartLookupKey(userID, shopID), currentCartID, cartTTL)
			pipe.SAdd(ctx, userIndexKey(userID), fmt.Sprintf("%s:%s", shopID, currentCartID))
			pipe.Expire(ctx, userIndexKey(userID), cartTTL)
		}
	} else {
		pipe.HSet(ctx, metaKey, "updated_at", now)
		pipe.HIncrBy(ctx, metaKey, "version", 1)
	}

	/* mutate line-item */
	var remainingCmd *redis.IntCmd
	if newQty == 0 {
		pipe.HDel(ctx, hashKey, variantID)
		remainingCmd = pipe.HLen(ctx, hashKey)
	} else {
		pipe.HSet(ctx, hashKey, variantID, int64(newQty))
	}

	/* TTL refresh */
	pipe.Expire(ctx, hashKey, cartTTL)
	pipe.Expire(ctx, metaKey, cartTTL)
	if userID != "" {
		pipe.Expire(ctx, userCartLookupKey(userID, shopID), cartTTL)
		if !createdNew { // refresh userIndexKey only when it already existed
			pipe.Expire(ctx, userIndexKey(userID), cartTTL)
		}
	}

	/* EXEC */
	if _, err = pipe.Exec(ctx); err != nil {
		return nil, connect.NewError(connect.CodeInternal, err)
	}

	/* empty cart deletion */
	if newQty == 0 && remainingCmd != nil && remainingCmd.Val() == 0 {
		if err := c.deleteCartKeys(ctx, shopID, currentCartID, userID); err != nil {
			log.Printf("deleteCartKeys: %v", err)
		}
		resp := connect.NewResponse(emptySetLineItemResponse(shop))
		deleteCookieForShop(shopID, resp.Header())
		return resp, nil
	}

	/* load + respond */
	cart, err := c.loadCart(ctx, shopID, currentCartID)
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, err)
	}

	resp := connect.NewResponse(&cartv1.SetLineItemResponse{Cart: cart})
	if createdNew {
		setCookieForShop(shopID, currentCartID, resp.Header())
	}
	return resp, nil
}


/* deleteCartKeys removes all Redis keys for a cart */
func (c *CartService) deleteCartKeys(ctx context.Context, shopID, cartID, userID string) error {
	pipe := c.rdb.TxPipeline()
	pipe.Del(ctx, cartHashKey(shopID, cartID))
	pipe.Del(ctx, cartMetaKey(shopID, cartID))
	if userID != "" {
		pipe.Del(ctx, userCartLookupKey(userID, shopID))
		pipe.SRem(ctx, userIndexKey(userID), fmt.Sprintf("%s:%s", shopID, cartID))
	}
	_, err := pipe.Exec(ctx)
	return err
}
