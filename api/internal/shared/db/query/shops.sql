-- name: CreateShop :one
INSERT INTO shops (name, slug, owner_id, phone, connect_account_id)
VALUES ($1, $2, $3, $4, $5)
RETURNING id, slug, name, owner_id, description, logo, phone, connect_account_id, created_at;

-- name: ListShops :many
SELECT id, slug, name, owner_id, description, logo, phone, connect_account_id, created_at
FROM shops
ORDER BY created_at DESC;

-- name: GetShopBySlug :one
SELECT id, slug, name, owner_id, description, logo, phone, connect_account_id, created_at
FROM shops
WHERE slug = $1;

-- name: GetShopByID :one
SELECT id, slug, name, owner_id, description, logo, phone, connect_account_id, created_at
FROM shops
WHERE id = $1;

-- name: GetShopsByIDs :many
SELECT id, slug, name, owner_id, description, logo, phone, connect_account_id, created_at
FROM shops
WHERE id = ANY($1::uuid[]);

-- name: ListShopsByOwner :many
SELECT id, slug, name, owner_id, description, logo, phone, connect_account_id, created_at
FROM shops
WHERE owner_id = $1
ORDER BY created_at DESC;