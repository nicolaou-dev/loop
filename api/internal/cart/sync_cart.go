package cart

import (
	"context"
	"fmt"
	"strconv"
	"strings"
	"time"

	"connectrpc.com/connect"
	cartv1 "github.com/loopmart/loopmart/api/gen/cart/v1"
	"github.com/loopmart/loopmart/api/internal/middleware"
	"github.com/redis/go-redis/v9"
	"google.golang.org/protobuf/types/known/timestamppb"
)

/* ───────────────────────── SyncCart ───────────────────────── */

func (c *CartService) SyncCart(
	ctx context.Context,
	req *connect.Request[cartv1.SyncCartRequest],
) (*connect.Response[cartv1.SyncCartResponse], error) {

	shopID := req.Msg.ShopId

	shop, err := c.ss.GetByID(ctx, shopID)
	if err != nil {
		return nil, connect.NewError(connect.CodeNotFound, err)
	}

	/* 1 ─ identity */
	authCtx, _ := middleware.GetAuthContext(ctx)
	userID := ""
	if authCtx != nil && authCtx.User != nil {
		userID = authCtx.User.Id
	}

	/* 2 ─ guest cart from cookie */
	guestCartID := readCookieFromConnectRequest(shopID, req)

	cartExists := func(id string) bool {
		return id != "" && c.rdb.Exists(ctx, cartHashKey(shopID, id)).Val() > 0
	}

	/* 3 ─ resolve */
	var finalCartID string

	switch {
	/* ─ Guests ─ */
	case userID == "":
		if cartExists(guestCartID) {
			finalCartID = guestCartID
		}

	/* ─ Authenticated ─ */
	default:
		lookupKey := userCartLookupKey(userID, shopID)
		userCartID, _ := c.rdb.Get(ctx, lookupKey).Result() // redis.Nil → ""

		switch {
		/* 3.1 first-login adopt */
		case userCartID == "" && cartExists(guestCartID):
			finalCartID = guestCartID
			pipe := c.rdb.TxPipeline()
			pipe.Set(ctx, lookupKey, guestCartID, cartTTL)
			pipe.SAdd(ctx, userIndexKey(userID), fmt.Sprintf("%s:%s", shopID, guestCartID))
			pipe.Expire(ctx, userIndexKey(userID), cartTTL)
			pipe.HSet(ctx, cartMetaKey(shopID, guestCartID), "user_id", userID)
			pipe.Expire(ctx, cartHashKey(shopID, guestCartID), cartTTL)
			pipe.Expire(ctx, cartMetaKey(shopID, guestCartID), cartTTL)
			pipe.Exec(ctx)

		/* 3.2 user already has cart (possible merge) */
		default:
			finalCartID = userCartID
			if guestCartID != "" && guestCartID != userCartID && cartExists(guestCartID) {
				if err := c.mergeGuestCart(ctx, shopID, userID, userCartID, guestCartID); err != nil {
					return nil, connect.NewError(connect.CodeInternal, err)
				}
			}
			/* refresh lookup + index TTL so an active user never loses mapping */
			if userCartID != "" {
				c.rdb.Expire(ctx, lookupKey, cartTTL)
				c.rdb.Expire(ctx, userIndexKey(userID), cartTTL)
			}
		}
	}

	/* 4 ─ empty result */
	if finalCartID == "" {
		return connect.NewResponse(&cartv1.SyncCartResponse{
			Cart: &cartv1.Cart{
				Id: "", ShopId: shopID, ShopSlug: shop.Slug, ShopName: shop.Name,
				Items:      []*cartv1.CartItem{},
				Subtotal:   0,
				TotalItems: 0, Version: 0,
				CreatedAt: timestamppb.Now(), UpdatedAt: timestamppb.Now(),
			},
		}), nil
	}

	/* 5 ─ load cart */
	cart, err := c.loadCart(ctx, shopID, finalCartID)
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, err)
	}

	resp := connect.NewResponse(&cartv1.SyncCartResponse{Cart: cart})

	/* 6 ─ cookie swap */
	if finalCartID != guestCartID {
		deleteCookieForShop(shopID, resp.Header())
		setCookieForShop(shopID, finalCartID, resp.Header())
	}

	return resp, nil
}

/* ─────────────────────── mergeGuestCart ───────────────────── */

func (c *CartService) mergeGuestCart(
	ctx context.Context,
	shopID, userID, userCartID, guestCartID string,
) error {

	guestHash := cartHashKey(shopID, guestCartID)
	userHash := cartHashKey(shopID, userCartID)

	guestItems, err := c.rdb.HGetAll(ctx, guestHash).Result()
	if err != nil || len(guestItems) == 0 {
		return err
	}

	/* 1 ─ copy quantities */
	pipe := c.rdb.TxPipeline()
	for pid, qStr := range guestItems {
		qty, _ := strconv.Atoi(qStr)
		if qty <= 0 {
			continue
		}
		existing := pipe.HGet(ctx, userHash, pid) // queued read
		pipe.HSet(ctx, userHash, pid, qty)        // provisional write

		// store pid on the StringCmd for later reference
		existing.Args() // force allocation so Args()[2] exists
		existing.SetErr(nil)
	}

	/* 2 ─ bump version / updated_at, refresh TTLs */
	metaKey := cartMetaKey(shopID, userCartID)
	pipe.HIncrBy(ctx, metaKey, "version", 1)
	pipe.HSet(ctx, metaKey, "updated_at", time.Now().Unix())
	pipe.Expire(ctx, userHash, cartTTL)
	pipe.Expire(ctx, metaKey, cartTTL)

	/* 3 ─ delete guest cart + stale index entry */
	pipe.Del(ctx, guestHash, cartMetaKey(shopID, guestCartID))
	pipe.SRem(ctx, userIndexKey(userID), fmt.Sprintf("%s:%s", shopID, guestCartID))

	cmds, err := pipe.Exec(ctx)
	if err != nil {
		return err
	}

	/* 4 ─ reconcile final quantities in a second pipeline */
	pipe = c.rdb.TxPipeline()
	for _, cmd := range cmds {
		g, ok := cmd.(*redis.StringCmd)
		if !ok || !strings.EqualFold(g.Name(), "hget") {
			continue
		}
		pid := g.Args()[2].(string)
		guestQty, _ := strconv.Atoi(guestItems[pid])
		existingQty, _ := strconv.Atoi(g.Val())
		newQty := min(existingQty+guestQty, 999)
		pipe.HSet(ctx, userHash, pid, newQty)
	}
	_, err = pipe.Exec(ctx)
	return err
}
