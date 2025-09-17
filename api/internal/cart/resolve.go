package cart

import (
	"context"

	"connectrpc.com/connect"
	"github.com/loopmart/loopmart/api/internal/middleware"
)

// RequestWithCartID is an interface for requests that contain a cart ID
type RequestWithCartID interface {
	GetCartId() string
}

// resolveCartID resolves the cart ID from multiple sources in order of precedence:
// 1. Explicit cart ID in request
// 2. Cookie
// 3. User lookup (for authenticated users)
func (c *CartService) resolveCartID(ctx context.Context, shopID string, req connect.AnyRequest) string {
	// Check explicit cart ID first
	if reqWithID := req.Any().(RequestWithCartID); reqWithID.GetCartId() != "" {
		return reqWithID.GetCartId()
	}

	// Get user ID if authenticated
	authCtx, _ := middleware.GetAuthContext(ctx)
	userID := ""
	if authCtx != nil && authCtx.User != nil {
		userID = authCtx.User.Id
	}

	// Try cookie first
	cartID := readCookieForShop(shopID, req.Header())

	// For authenticated users without cookie, check user lookup
	if userID != "" && cartID == "" {
		if id, _ := c.rdb.Get(ctx, userCartLookupKey(userID, shopID)).Result(); id != "" {
			cartID = id
		}
	}

	return cartID
}

