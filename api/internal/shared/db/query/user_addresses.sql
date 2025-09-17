-- name: CreateUserAddress :one
INSERT INTO user_addresses (
    user_id,
    label,
    name,
    line1,
    line2,
    city,
    postal_code,
    country,
    phone,
    is_default
) VALUES (
    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10
) RETURNING *;

-- name: GetUserAddresses :many
SELECT * FROM user_addresses 
WHERE user_id = $1 
ORDER BY is_default DESC, created_at DESC;

-- name: GetUserAddressByID :one
SELECT * FROM user_addresses 
WHERE id = $1 AND user_id = $2;

-- name: GetUserAddress :one
SELECT * FROM user_addresses 
WHERE id = $1 AND user_id = $2;

-- name: UpdateUserAddress :one
UPDATE user_addresses 
SET 
    label = $3,
    name = $4,
    line1 = $5,
    line2 = $6,
    city = $7,
    postal_code = $8,
    country = $9,
    phone = $10,
    is_default = $11,
    updated_at = NOW()
WHERE id = $1 AND user_id = $2
RETURNING *;

-- name: SetDefaultAddress :exec
UPDATE user_addresses 
SET is_default = CASE WHEN id = $2 THEN TRUE ELSE FALSE END,
    updated_at = NOW()
WHERE user_id = $1;

-- name: DeleteUserAddress :exec
DELETE FROM user_addresses 
WHERE id = $1;

-- name: GetDefaultUserAddress :one
SELECT * FROM user_addresses 
WHERE user_id = $1 AND is_default = TRUE
LIMIT 1;