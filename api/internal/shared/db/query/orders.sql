-- name: CreateOrder :one
INSERT INTO orders (
    shop_id, shop_name, shop_slug, checkout_session_id, stripe_payment_intent_id, user_id,
    status, customer_email, customer_name,
    shipping_address_line1, shipping_address_line2, shipping_address_city,
    shipping_address_postal_code, shipping_address_country,
    subtotal, total, payment_method_id, card_brand, card_last4, card_exp_month, card_exp_year, card_funding
) VALUES (
    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22
) RETURNING *;

-- name: CreateOrderItem :one
INSERT INTO order_items (
    order_id, product_id, variant_id, product_name, quantity,
    unit_price, total_price, image_url, selected_options
) VALUES (
    $1, $2, $3, $4, $5, $6, $7, $8, $9
) RETURNING *;

-- name: GetOrder :one
SELECT * FROM orders WHERE id = $1;

-- name: GetOrderItems :many
SELECT * FROM order_items WHERE order_id = $1 ORDER BY created_at;

-- name: GetItemsByOrderIDs :many
SELECT * FROM order_items WHERE order_id = ANY($1::uuid[]) ORDER BY created_at;

-- name: ListOrdersByShop :many
SELECT * FROM orders 
WHERE shop_id = $1 
ORDER BY created_at DESC 
LIMIT $2 OFFSET $3;

-- name: CountOrdersByShop :one
SELECT COUNT(*) FROM orders WHERE shop_id = $1;

-- name: UpdateOrderStatus :one
UPDATE orders 
SET status = $2, stripe_payment_intent_id = $3, updated_at = NOW() 
WHERE id = $1
RETURNING *;

-- name: UpdateOrderCheckoutSessionID :one
UPDATE orders 
SET checkout_session_id = $2, updated_at = NOW() 
WHERE id = $1
RETURNING *;

-- name: GetOrderByID :one
SELECT * FROM orders WHERE id = $1;

-- name: UpdateOrderShippingAddress :one
UPDATE orders 
SET shipping_address_line1 = $2, 
    shipping_address_line2 = $3, 
    shipping_address_city = $4, 
    shipping_address_postal_code = $5, 
    shipping_address_country = $6, 
    updated_at = NOW() 
WHERE id = $1
RETURNING *;

-- name: GetOrderByCheckoutSessionID :one
SELECT * FROM orders WHERE checkout_session_id = $1;

-- name: ListOrdersByUser :many
SELECT * FROM orders 
WHERE user_id = $1 
ORDER BY created_at DESC 
LIMIT $2 OFFSET $3;

-- name: CountOrdersByUser :one
SELECT COUNT(*) FROM orders WHERE user_id = $1;
