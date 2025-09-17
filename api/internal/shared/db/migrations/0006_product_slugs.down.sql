-- Drop indexes
DROP INDEX IF EXISTS idx_products_shop_slug;
DROP INDEX IF EXISTS idx_products_slug;

-- Drop slug column
ALTER TABLE products DROP COLUMN slug;

-- Drop slug generation function
DROP FUNCTION IF EXISTS generate_slug(TEXT);