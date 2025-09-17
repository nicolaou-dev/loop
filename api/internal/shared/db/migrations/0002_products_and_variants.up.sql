-- Products table: Core product information
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shop_id TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    price BIGINT NOT NULL,
    image_url TEXT NOT NULL DEFAULT 'https://res.cloudinary.com/loopmart/image/upload/v1683122461/no-image-placeholder_ddltgl.svg',
    has_variants BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Product variants table: Variants with JSON storage for options
CREATE TABLE product_variants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    price BIGINT NOT NULL,
    position INT NOT NULL DEFAULT 0,
    selected_options JSONB,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for products
CREATE INDEX idx_products_shop_id ON products(shop_id);
CREATE INDEX idx_products_created_at ON products(created_at);

-- Indexes for product variants
CREATE INDEX idx_product_variants_product_id ON product_variants(product_id);
CREATE INDEX idx_product_variants_active ON product_variants(product_id, is_active);

-- Unique constraint for variant combinations per product
-- This ensures no duplicate option combinations within a product
CREATE UNIQUE INDEX idx_product_variants_unique_options 
ON product_variants(product_id, selected_options) 
WHERE is_active = TRUE;