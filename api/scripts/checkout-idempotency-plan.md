# Checkout Session Idempotency Implementation Plan

## Overview
Make checkout sessions idempotent using cart ID and version-based staleness detection to prevent duplicate orders and handle concurrent modifications.

## Database Schema Changes

### 1. Checkout Sessions Table
```sql
-- Add cart tracking columns
ALTER TABLE checkout_sessions 
ADD COLUMN cart_id VARCHAR(36),
ADD COLUMN cart_version BIGINT NOT NULL DEFAULT 0;

-- Unique constraint: one pending checkout per cart
CREATE UNIQUE INDEX idx_checkout_sessions_cart_pending 
ON checkout_sessions(cart_id) 
WHERE status = 'pending';
```

### 2. Checkout Session Items Cascade
```sql
-- Add cascade delete for cleanup
ALTER TABLE checkout_session_items 
ADD CONSTRAINT fk_checkout_session 
FOREIGN KEY (checkout_session_id) REFERENCES checkout_sessions(id) 
ON DELETE CASCADE;
```

## Implementation Details

### 1. Session Creation (Handle Concurrent "Pay" Clicks)
```go
func (cs *CheckoutService) CreateCheckoutSession(cartID, shopID string) (*CheckoutSession, error) {
    // Get current cart version from Redis
    cart, err := cs.cartService.GetCart(ctx, &GetCartRequest{
        ShopId: shopID,
        CartId: cartID,
    })
    if err != nil {
        return nil, err
    }

    // Single DB transaction for session creation
    tx := cs.db.Begin()
    defer tx.Rollback()

    var session CheckoutSession
    err = tx.QueryRow(`
        INSERT INTO checkout_sessions (cart_id, cart_version, shop_id, status, created_at, updated_at)
        VALUES ($1, $2, $3, 'pending', NOW(), NOW())
        ON CONFLICT (cart_id) WHERE status='pending'
        DO UPDATE SET updated_at = NOW()
        RETURNING id, status, cart_version, shop_id, created_at, updated_at
    `, cartID, cart.Version, shopID).Scan(
        &session.ID, &session.Status, &session.CartVersion, 
        &session.ShopID, &session.CreatedAt, &session.UpdatedAt,
    )
    
    if err != nil {
        return nil, err
    }

    // Snapshot cart items (idempotent with ON CONFLICT)
    _, err = tx.Exec(`
        INSERT INTO checkout_session_items (checkout_session_id, product_id, quantity, price, name, image_url)
        SELECT $1, product_id, quantity, unit_price, product_name, image_url 
        FROM cart_items_view WHERE cart_id = $2
        ON CONFLICT (checkout_session_id, product_id) DO NOTHING
    `, session.ID, cartID)
    
    if err != nil {
        return nil, err
    }

    tx.Commit()
    return &session, nil
}
```

### 2. Complete Checkout (Version Validation)
```go
func (cs *CheckoutService) CompleteCheckout(checkoutID string) (*Order, error) {
    // Get checkout session
    session, err := cs.queries.GetCheckoutSessionByID(ctx, checkoutID)
    if err != nil {
        return nil, err
    }

    // Validate cart hasn't changed since checkout creation
    currentCart, err := cs.cartService.GetCart(ctx, &GetCartRequest{
        ShopId: session.ShopID,
        CartId: session.CartID,
    })
    if err != nil {
        return nil, err
    }

    if currentCart.Version != session.CartVersion {
        // Mark session as stale
        cs.queries.UpdateCheckoutSessionStatus(ctx, UpdateCheckoutSessionStatusParams{
            ID:     session.ID,
            Status: "stale",
        })
        
        // Return HTTP 412 with session ID for graceful FE handling
        return nil, connect.NewError(connect.CodeFailedPrecondition, 
            fmt.Errorf("cart was modified during checkout (session: %s)", session.ID))
    }

    // Create order (existing logic)
    order, err := cs.createOrderFromSession(ctx, session)
    if err != nil {
        return nil, err
    }

    // Mark session as completed
    cs.queries.UpdateCheckoutSessionStatus(ctx, UpdateCheckoutSessionStatusParams{
        ID:     session.ID,
        Status: "completed",
    })

    // Delete cart AFTER order is committed (prevents orphaned orders)
    cs.cartService.DeleteCart(ctx, &DeleteCartRequest{
        ShopId: session.ShopID,
        CartId: session.CartID,
    })

    return order, nil
}
```

### 3. Cart Version Management
The cart service already increments version on every modification:
```go
// In SetLineItem (already implemented)
pipe.HIncrBy(ctx, metaKey, "version", 1)
```

## Race Condition Handling

### Session Creation Race
- **Problem**: Multiple "Pay" button clicks
- **Solution**: `ON CONFLICT DO UPDATE` ensures both callers get same session
- **Result**: Idempotent - same cart always gets same pending session

### Version Snapshot Race  
- **Problem**: Cart modified between reading version and creating session
- **Solution**: Since Redis version never decreases, snapshot is safe
- **Result**: Session captures point-in-time cart state

### Line Item Duplication
- **Problem**: Retry could duplicate checkout items
- **Solution**: `ON CONFLICT DO NOTHING` on composite key
- **Result**: Idempotent item insertion

## Error Handling

### Frontend Integration
```typescript
// Handle version mismatch
if (error.code === 'FAILED_PRECONDITION') {
  const sessionId = extractSessionId(error.message);
  showBanner('Cart was modified during checkout. Please refresh.');
  // Optionally redirect to cart or restart checkout
}
```

### HTTP Status Mapping
- `FAILED_PRECONDITION` → HTTP 412 Precondition Failed
- Clear message for cart staleness

## Benefits

1. **Idempotent Operations**: Same cart + version = same checkout session
2. **Concurrent Safety**: Multiple "Pay" clicks handled gracefully  
3. **Change Detection**: Any cart modification invalidates checkout
4. **Race Condition Free**: Atomic operations prevent inconsistent state
5. **Clean UX**: Clear error messages guide user recovery

## Migration Strategy

1. **Add columns** to checkout_sessions table
2. **Create unique index** for pending sessions
3. **Update checkout creation** to capture cart version
4. **Update completion logic** to validate version
5. **Add cascade constraints** for cleanup
6. **Deploy with feature flag** for gradual rollout

## Testing Scenarios

1. **Double-click "Pay"** → Same session returned
2. **Modify cart during checkout** → Completion fails with 412
3. **Concurrent checkouts** → Only one pending session exists
4. **Abandoned sessions** → Items cleaned up automatically
5. **Redis/Postgres consistency** → Version tracking works across stores