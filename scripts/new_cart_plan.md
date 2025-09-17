# Redis-Based Cart System Implementation Plan

## Overview
Replace the current line-item based checkout with a Redis-powered cart system that supports:
- One cart per (user, shop) combination
- Guest cart persistence via cookies
- Cart merging on login
- Fast cart operations with Redis
- No PostgreSQL cart storage (checkout sessions provide audit trail)

## Redis Data Structure

```
# Active cart data
cart:<cart_id> → hash {
  "shop_id": "uuid",
  "user_id": "uuid" (optional, empty for guest),
  "product_<uuid>": "quantity",
  "updated_at": "timestamp"
}

# User cart lookup (for logged-in users)
user_cart:<user_id>:<shop_id> → "cart_id"

# TTL: 30 days on all cart keys
```

## Cookie Strategy
- One cookie per shop: `cart_<shop_id>`
- HttpOnly, SameSite=Lax, Path=/
- URL-encode shop IDs for cookie names

## Implementation Phases

### Phase 1: Foundation
- [ ] Add Redis client to cart service
- [ ] Create cart protobuf definitions
- [ ] Implement cookie helper functions
- [ ] Design Redis key patterns and TTL

### Phase 2: Core Cart Operations
- [ ] GetCart: Load from Redis, fallback to user lookup
- [ ] SyncCart: Handle guest/user cart resolution and merging
- [ ] AddItem: HINCRBY for quantity updates
- [ ] UpdateItem: HSET for quantity changes
- [ ] RemoveItem: HDEL for item removal

### Phase 3: User Management
- [ ] Cart merging logic on login
- [ ] User cart lookup table management
- [ ] Anonymous to authenticated cart adoption

### Phase 4: Checkout Integration
- [ ] Update InitCustomCheckout to accept cart_id
- [ ] Load cart from Redis during checkout
- [ ] Validate cart belongs to specified shop
- [ ] Remove cart snapshotting (checkout session is the audit)

### Phase 5: Testing & Cleanup
- [ ] Unit tests for Redis operations
- [ ] Integration tests for cart merging
- [ ] Checkout flow testing
- [ ] Remove old cart-related PostgreSQL code

## API Changes

### Current (line items)
```proto
message InitCustomCheckoutRequest {
  string shop_id = 1;
  repeated LineItem items = 2;
}
```

### New (cart-based)
```proto
message InitCustomCheckoutRequest {
  string shop_id = 1;
  string cart_id = 2;
}
```

## Benefits
- **Performance**: Redis operations vs PostgreSQL queries
- **Automatic expiration**: 30-day TTL, no cleanup jobs
- **Atomic operations**: Safe concurrent cart updates
- **Simplified audit**: Checkout sessions already provide full audit trail
- **Multi-shop support**: Separate carts per shop
- **Guest experience**: Seamless cart persistence and login merging

## Migration Strategy
1. Build cart service alongside existing checkout
2. Update checkout service to accept both cart_id and line_items
3. Frontend gradually migrates to cart-based flow
4. Remove line_items support once migration complete