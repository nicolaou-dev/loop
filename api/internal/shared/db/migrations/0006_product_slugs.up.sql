-- Add slug column to products table
ALTER TABLE products ADD COLUMN slug TEXT;

-- Create a function to generate slug from name
CREATE OR REPLACE FUNCTION generate_slug(input_text TEXT) RETURNS TEXT AS $$
BEGIN
    RETURN lower(
        regexp_replace(
            regexp_replace(
                regexp_replace(
                    regexp_replace(
                        input_text,
                        '[^\w\s-]', '', 'g'  -- Remove non-alphanumeric chars except spaces and hyphens
                    ),
                    '\s+', '-', 'g'  -- Replace spaces with hyphens
                ),
                '-+', '-', 'g'  -- Replace multiple hyphens with single hyphen
            ),
            '^-|-$', '', 'g'  -- Remove leading/trailing hyphens
        )
    );
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Generate slugs for existing products
UPDATE products 
SET slug = generate_slug(name)
WHERE slug IS NULL;

-- Handle duplicate slugs within the same shop by appending numbers
WITH duplicates AS (
    SELECT 
        id,
        shop_id,
        slug,
        ROW_NUMBER() OVER (PARTITION BY shop_id, slug ORDER BY created_at) as rn
    FROM products
    WHERE slug IS NOT NULL
)
UPDATE products p
SET slug = CASE 
    WHEN d.rn = 1 THEN d.slug
    ELSE d.slug || '-' || d.rn
END
FROM duplicates d
WHERE p.id = d.id AND d.rn > 1;

-- Make slug column NOT NULL after populating
ALTER TABLE products ALTER COLUMN slug SET NOT NULL;

-- Create unique index for shop_id + slug combination
CREATE UNIQUE INDEX idx_products_shop_slug ON products(shop_id, slug);

-- Create index for faster slug lookups
CREATE INDEX idx_products_slug ON products(slug);