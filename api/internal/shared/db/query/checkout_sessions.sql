-- name: CreateCheckoutSession :one
INSERT INTO checkout_sessions (
    user_id,
    shop_id,
    subtotal,
    total,
    setup_intent_id,
    connected_account_id
) VALUES (
    $1, $2, $3, $4, $5, $6
) RETURNING *;

-- name: CreateCheckoutSessionItem :one
INSERT INTO checkout_session_items (
    checkout_session_id,
    product_id,
    name,
    quantity,
    price
) VALUES (
    $1, $2, $3, $4, $5
) RETURNING *;

-- name: CreateCheckoutSessionItemsBatch :exec
INSERT INTO checkout_session_items (
    checkout_session_id,
    product_id,
    variant_id,
    name,
    quantity,
    price,
    total_price,
    image_url,
    selected_options
) VALUES (
    sqlc.arg(checkout_session_id),
    unnest(sqlc.arg(product_ids)::uuid[]),
    unnest(sqlc.arg(variant_ids)::uuid[]),
    unnest(sqlc.arg(names)::text[]),
    unnest(sqlc.arg(quantities)::integer[]),
    unnest(sqlc.arg(prices)::bigint[]),
    unnest(sqlc.arg(total_prices)::bigint[]),
    unnest(sqlc.arg(image_urls)::text[]),
    unnest(sqlc.arg(selected_options)::jsonb[])
) ON CONFLICT (checkout_session_id, variant_id)
DO UPDATE SET
    product_id = EXCLUDED.product_id,
    quantity = EXCLUDED.quantity,
    price = EXCLUDED.price,
    total_price = EXCLUDED.total_price,
    image_url = EXCLUDED.image_url,
    selected_options = EXCLUDED.selected_options;

-- name: GetCheckoutSessionByID :one
SELECT * FROM checkout_sessions
WHERE id = $1 AND expires_at > NOW();

-- name: GetCheckoutSessionItems :many
SELECT * FROM checkout_session_items
WHERE checkout_session_id = $1;

-- name: UpdateCheckoutSessionPaymentIntent :one
UPDATE checkout_sessions
SET payment_intent_id = $2,
    updated_at = NOW()
WHERE id = $1
RETURNING *;

-- name: UpdateCheckoutSessionUserID :one
UPDATE checkout_sessions
SET user_id = $2,
    updated_at = NOW()
WHERE id = $1
RETURNING *;

-- name: UpdateCheckoutSessionStatus :one
UPDATE checkout_sessions
SET status = $2,
    updated_at = NOW()
WHERE id = $1
RETURNING *;

-- name: UpdateCheckoutSessionShipping :one
UPDATE checkout_sessions
SET shipping_address_line1 = $2,
    shipping_address_line2 = $3,
    shipping_address_city = $4,
    shipping_address_postal_code = $5,
    shipping_address_country = $6,
    name = $7,
    phone = $8,
    updated_at = NOW()
WHERE id = $1
RETURNING *;

-- name: UpdateCheckoutSessionSetupIntent :one
UPDATE checkout_sessions
SET setup_intent_id = $2,
    updated_at = NOW()
WHERE id = $1
RETURNING *;

-- name: UpdateCheckoutSessionContact :one
UPDATE checkout_sessions
SET email = $2,
    name = $3,
    phone = $4,
    updated_at = NOW()
WHERE id = $1
RETURNING *;

-- name: UpsertCheckoutSession :one
INSERT INTO checkout_sessions (
    cart_id,
    cart_version,
    user_id,
    shop_id,
    subtotal,
    total,
    connected_account_id,
    email,
    name,
    phone
) VALUES (
    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10
) ON CONFLICT (cart_id) WHERE status = 'pending' AND cart_id IS NOT NULL
DO UPDATE SET
    cart_version = EXCLUDED.cart_version,
    subtotal = EXCLUDED.subtotal,
    total = EXCLUDED.total,
    email = EXCLUDED.email,
    name = EXCLUDED.name,
    phone = EXCLUDED.phone,
    payment_intent_id = NULL,
    updated_at = NOW()
RETURNING *;

-- name: UpdateCheckoutSessionPaymentMethod :one
UPDATE checkout_sessions
SET payment_method_id = $2,
    updated_at = NOW()
WHERE id = $1
RETURNING *;

-- name: CleanupExpiredCheckoutSessions :exec
DELETE FROM checkout_sessions
WHERE expires_at < NOW();