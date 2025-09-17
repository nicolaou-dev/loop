-- Checkout sessions table: Shopping cart checkout process
CREATE TABLE checkout_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT, -- Nullable for guest checkout
    shop_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    
    -- Payment details
    payment_intent_id TEXT,
    payment_method_id TEXT,
    setup_intent_id TEXT,
    connected_account_id TEXT,
    
    -- Amounts
    subtotal BIGINT NOT NULL,
    total BIGINT NOT NULL,
    
    -- Contact information
    email TEXT,
    name TEXT,
    phone TEXT,
    
    -- Shipping address
    shipping_address_line1 TEXT,
    shipping_address_line2 TEXT,
    shipping_address_city TEXT,
    shipping_address_postal_code TEXT,
    shipping_address_country TEXT,
    
    -- Cart tracking
    cart_id VARCHAR(36),
    cart_version BIGINT NOT NULL DEFAULT 0,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() + INTERVAL '30 minutes'
);

-- Checkout session items table: Items in checkout
CREATE TABLE checkout_session_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    checkout_session_id UUID NOT NULL REFERENCES checkout_sessions(id) ON DELETE CASCADE,
    product_id UUID NOT NULL,
    variant_id UUID NOT NULL REFERENCES product_variants(id),
    name VARCHAR(255) NOT NULL DEFAULT '',
    quantity INTEGER NOT NULL,
    price BIGINT NOT NULL,
    total_price BIGINT NOT NULL DEFAULT 0,
    image_url VARCHAR(500),
    selected_options JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for checkout sessions
CREATE INDEX idx_checkout_sessions_user_id ON checkout_sessions(user_id);
CREATE INDEX idx_checkout_sessions_shop_id ON checkout_sessions(shop_id);
CREATE INDEX idx_checkout_sessions_status ON checkout_sessions(status);
CREATE INDEX idx_checkout_sessions_expires_at ON checkout_sessions(expires_at);
CREATE INDEX idx_checkout_sessions_cart_id ON checkout_sessions(cart_id);

-- Indexes for checkout session items
CREATE INDEX idx_checkout_session_items_session_id ON checkout_session_items(checkout_session_id);
CREATE INDEX idx_checkout_session_items_variant_id ON checkout_session_items(variant_id);

-- Unique constraints
CREATE UNIQUE INDEX idx_checkout_sessions_cart_id_pending 
ON checkout_sessions(cart_id) 
WHERE status = 'pending' AND cart_id IS NOT NULL;

CREATE UNIQUE INDEX idx_checkout_sessions_payment_intent 
ON checkout_sessions(id) 
WHERE payment_intent_id IS NOT NULL;

ALTER TABLE checkout_session_items 
ADD CONSTRAINT checkout_session_items_checkout_session_id_variant_id_key 
UNIQUE (checkout_session_id, variant_id);