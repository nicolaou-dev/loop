-- name: CreateProduct :one
INSERT INTO products (
    id,
    shop_id,
    name,
    description,
    price,
    has_variants,
    slug
) VALUES (
    $1, $2, $3, $4, $5, $6, $7
) RETURNING *;

-- name: GetProduct :one
SELECT
    id,
    shop_id,
    name,
    description,
    price,
    image_url,
    has_variants,
    slug
FROM products
WHERE id = $1
LIMIT 1;

-- name: GetProductBySlug :one
SELECT
    id,
    shop_id,
    name,
    description,
    price,
    image_url,
    has_variants,
    slug
FROM products
WHERE shop_id = $1 AND slug = $2
LIMIT 1;


-- name: UpdateProduct :one
UPDATE products
SET
    name = $2,
    description = $3,
    price = $4
WHERE id = $1
RETURNING *;

-- name: UpdateProductImage :one
UPDATE products
SET image_url = $2
WHERE id = $1
RETURNING *;

-- name: ListProducts :many
SELECT
    id,
    shop_id,
    name,
    description,
    price,
    image_url,
    has_variants,
    slug
FROM products
WHERE shop_id = $1
ORDER BY created_at DESC
LIMIT $2 OFFSET $3;

-- name: GetProductsByIDs :many
SELECT
    id,
    shop_id,
    name,
    description,
    price,
    image_url,
    has_variants,
    slug
FROM products
WHERE id = ANY($1::uuid[])
ORDER BY array_position($1::uuid[], id);

-- name: GetProductCountByShop :one
SELECT COUNT(*) AS count
FROM products
WHERE shop_id = $1;


-- name: CreateProductVariant :one
INSERT INTO product_variants (
    id,
    product_id,
    price,
    selected_options,
    is_active
) VALUES (
    $1, $2, $3, $4, $5
) RETURNING *;

-- name: BulkCreateProductVariants :copyfrom
INSERT INTO product_variants (
    id,
    product_id,
    price,
    selected_options,
    is_active
) VALUES (
    $1, $2, $3, $4, $5
);


-- name: GetProductVariants :many
SELECT
    pv.id,
    pv.product_id,
    pv.price,
    pv.selected_options,
    pv.is_active
FROM product_variants pv
WHERE pv.product_id = $1
ORDER BY pv.created_at;

-- name: DeleteProductVariants :exec
DELETE FROM product_variants
WHERE product_id = $1;

-- name: DeleteProductVariant :exec
DELETE FROM product_variants
WHERE id = $1;

-- name: BulkDeleteProductVariants :exec
DELETE FROM product_variants
WHERE id = ANY($1::uuid[]);

-- name: UpdateProductHasVariants :exec
UPDATE products
SET has_variants = $2
WHERE id = $1;

-- name: GetVariantWithProduct :one
SELECT
    pv.id as variant_id,
    pv.price as variant_price,
    pv.selected_options as variant_selected_options,
    pv.is_active as variant_is_active,
    p.id as product_id,
    p.shop_id,
    p.name as product_name,
    p.description as product_description,
    p.image_url,
    p.has_variants,
    p.slug
FROM product_variants pv
JOIN products p ON p.id = pv.product_id
WHERE pv.id = $1 AND pv.is_active = true;

-- name: BatchGetVariantsWithProducts :many
SELECT
    pv.id as variant_id,
    pv.price as variant_price,
    pv.selected_options as variant_selected_options,
    pv.is_active as variant_is_active,
    p.id as product_id,
    p.shop_id,
    p.name as product_name,
    p.description as product_description,
    p.image_url,
    p.has_variants,
    p.slug
FROM product_variants pv
JOIN products p ON p.id = pv.product_id
WHERE pv.id = ANY($1::uuid[])
ORDER BY array_position($1::uuid[], pv.id);

-- name: UpdateProductVariant :one
UPDATE product_variants
SET
    price = $2,
    selected_options = $3
WHERE id = $1
RETURNING *;

-- name: BulkUpdateProductVariants :exec
UPDATE product_variants AS pv
SET
    price = v.price::bigint,
    selected_options = v.selected_options::jsonb
FROM (
    SELECT unnest($1::uuid[]) AS id,
           unnest($2::bigint[]) AS price,
           unnest($3::jsonb[]) AS selected_options
) AS v
WHERE pv.id = v.id;

-- name: ArchiveProductVariant :exec
UPDATE product_variants
SET is_active = false
WHERE id = $1;

-- name: BulkArchiveProductVariants :exec
UPDATE product_variants
SET is_active = false
WHERE id = ANY($1::uuid[]);

-- name: CheckVariantHasOrders :one
SELECT EXISTS(
    SELECT 1
    FROM order_items
    WHERE variant_id = $1
) as has_orders;

-- name: BatchCheckVariantsHaveOrders :many
SELECT 
    pv.id as variant_id,
    EXISTS(
        SELECT 1
        FROM order_items oi
        WHERE oi.variant_id = pv.id
    ) as has_orders
FROM product_variants pv
WHERE pv.id = ANY($1::uuid[]);

-- name: GetActiveProductVariants :many
SELECT
    pv.id,
    pv.product_id,
    pv.price,
    pv.selected_options,
    pv.is_active
FROM product_variants pv
WHERE pv.product_id = $1 AND pv.is_active = true
ORDER BY pv.created_at;

