package user

import (
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/loopmart/loopmart/api/internal/shared/db"
	"github.com/stripe/stripe-go/v82"
)

type UserService struct {
	pool         *pgxpool.Pool
	queries      *db.Queries
	stripeClient *stripe.Client
}

func NewUserService(pool *pgxpool.Pool, stripeClient *stripe.Client) *UserService {
	return &UserService{
		pool:         pool,
		queries:      db.New(pool),
		stripeClient: stripeClient,
	}
}