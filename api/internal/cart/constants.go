package cart

import (
	"fmt"
	"time"
)

const cartTTL = 30 * 24 * time.Hour // 30 days

// Redis key patterns
const (
	// Hash keys for cart data
	cartHashPrefix = "cart:h:"  // cart:h:<shopID>:<cartID> -> hash of productID->qty
	cartMetaPrefix = "cart:m:"  // cart:m:<shopID>:<cartID> -> hash of metadata
	
	// User lookup keys
	userCartPrefix = "user_cart:" // user_cart:<userID>:<shopID> -> cartID
	userIndexPrefix = "user_carts:" // user_carts:<userID> -> set of cart keys
)

// cartHashKey returns the Redis hash key for cart items
func cartHashKey(shopID, cartID string) string {
	return fmt.Sprintf("%s%s:%s", cartHashPrefix, shopID, cartID)
}

// cartMetaKey returns the Redis hash key for cart metadata
func cartMetaKey(shopID, cartID string) string {
	return fmt.Sprintf("%s%s:%s", cartMetaPrefix, shopID, cartID)
}

func userCartLookupKey(userID, shopID string) string {
	return fmt.Sprintf("%s%s:%s", userCartPrefix, userID, shopID)
}

func userIndexKey(userID string) string {
	return fmt.Sprintf("%s%s", userIndexPrefix, userID)
}
