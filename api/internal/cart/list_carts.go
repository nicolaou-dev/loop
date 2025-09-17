package cart

import (
	"context"
	"fmt"
	"net/http"
	"net/url"
	"strings"

	"connectrpc.com/connect"
	cartv1 "github.com/loopmart/loopmart/api/gen/cart/v1"
	"github.com/loopmart/loopmart/api/internal/middleware"
	"github.com/redis/go-redis/v9"
)

/* ───────────────────────── types ───────────────────────── */

type pair struct{ shopID, cart string }

func cookiePairs(h http.Header) []pair {
	out := []pair{}
	for _, ck := range (&http.Request{Header: h}).Cookies() {
		if !strings.HasPrefix(ck.Name, "cart_") || ck.Value == "" {
			continue
		}
		shopID, _ := url.PathUnescape(strings.TrimPrefix(ck.Name, "cart_"))
		out = append(out, pair{shopID, ck.Value})
	}
	return out
}

/* ─────────────────────── ListCarts RPC ───────────────────── */

func (c *CartService) ListCarts(
	ctx context.Context,
	req *connect.Request[cartv1.ListCartsRequest],
) (*connect.Response[cartv1.ListCartsResponse], error) {

	/* 1 ─ identity */
	authCtx, _ := middleware.GetAuthContext(ctx)
	var userID string
	if authCtx != nil && authCtx.User != nil {
		userID = authCtx.User.Id
	}

	/* 2 ─ collect distinct <shop,cart> pairs */
	pairs := map[pair]struct{}{}
	for _, p := range cookiePairs(req.Header()) {
		pairs[p] = struct{}{}
	}
	if userID != "" {
		raw, err := c.rdb.SMembers(ctx, userIndexKey(userID)).Result()
		if err != nil && err != redis.Nil {
			return nil, connect.NewError(connect.CodeInternal, err)
		}
		for _, entry := range raw {
			if parts := strings.SplitN(entry, ":", 2); len(parts) == 2 {
				pairs[pair{parts[0], parts[1]}] = struct{}{}
			}
		}
	}
	if len(pairs) == 0 {
		return connect.NewResponse(&cartv1.ListCartsResponse{}), nil
	}

	/* 3 ─ load each cart using loadCart method */
	carts := []*cartv1.Cart{}

	for p := range pairs {
		cart, err := c.loadCart(ctx, p.shopID, p.cart)
		if err != nil {
			// Skip carts that can't be loaded
			continue
		}

		// Skip empty carts and clean up stale entries
		if len(cart.Items) == 0 {
			if userID != "" {
				c.rdb.SRem(ctx, userIndexKey(userID),
					fmt.Sprintf("%s:%s", p.shopID, p.cart))
			}
			// also drop leftover meta
			c.rdb.Del(ctx, cartMetaKey(p.shopID, p.cart))
			continue
		}

		carts = append(carts, cart)
	}

	return connect.NewResponse(&cartv1.ListCartsResponse{Carts: carts}), nil
}
