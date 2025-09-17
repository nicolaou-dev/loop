-- Orders table: Completed orders
CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shop_id TEXT NOT NULL,
    shop_name VARCHAR(100) NOT NULL,
    shop_slug VARCHAR(100) NOT NULL,
    checkout_session_id VARCHAR(255) UNIQUE NOT NULL,
    stripe_payment_intent_id VARCHAR(255),
    user_id TEXT NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'unfulfilled',
    
    -- Customer information
    customer_email VARCHAR(255) NOT NULL,
    customer_name VARCHAR(100) NOT NULL,
    
    -- Shipping address
    shipping_address_line1 TEXT,
    shipping_address_line2 TEXT,
    shipping_address_city TEXT,
    shipping_address_postal_code TEXT,
    shipping_address_country TEXT,
    
    -- Amounts
    subtotal BIGINT NOT NULL,
    total BIGINT NOT NULL,
    
    -- Payment information
    payment_method_id TEXT,
    card_brand TEXT,
    card_last4 TEXT,
    card_exp_month INT,
    card_exp_year INT,
    card_funding TEXT,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Order items table: Line items in orders
CREATE TABLE order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id),
    variant_id UUID NOT NULL REFERENCES product_variants(id),
    product_name VARCHAR(100) NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price BIGINT NOT NULL,
    total_price BIGINT NOT NULL,
    image_url TEXT,
    selected_options JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for orders
CREATE INDEX idx_orders_shop_id ON orders(shop_id);
CREATE INDEX idx_orders_shop_slug ON orders(shop_slug);
CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created_at ON orders(created_at);
CREATE INDEX idx_orders_checkout_session_id ON orders(checkout_session_id);

-- Indexes for order items
CREATE INDEX idx_order_items_order_id ON order_items(order_id);
CREATE INDEX idx_order_items_product_id ON order_items(product_id);
CREATE INDEX idx_order_items_variant_id ON order_items(variant_id);
