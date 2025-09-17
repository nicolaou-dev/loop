-- name: CreateUser :one
INSERT INTO "user" (
    id,
    email,
    "emailVerified",
    name,
    "stripeCustomerId"
) VALUES (
    $1, $2, $3, $4, $5
)
RETURNING *;

-- name: GetUserByEmail :one
SELECT * FROM "user"
WHERE email = $1
LIMIT 1;

-- name: GetUserByID :one
SELECT * FROM "user"
WHERE id = $1
LIMIT 1;

-- name: GetUser :one
SELECT * FROM "user"
WHERE id = $1
LIMIT 1;

-- name: UpdateUserStripeCustomerID :one
UPDATE "user"
SET "stripeCustomerId" = $2,
    "updatedAt" = NOW()
WHERE id = $1
RETURNING *;