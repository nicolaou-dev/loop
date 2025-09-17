package order

import (
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/loopmart/loopmart/api/gen/order/v1/orderv1connect"
	"github.com/loopmart/loopmart/api/internal/payment"
	"github.com/loopmart/loopmart/api/internal/shared/db"
	"github.com/loopmart/loopmart/api/internal/shop"
	"github.com/stripe/stripe-go/v82"
)

var _ orderv1connect.OrderServiceHandler = (*OrderService)(nil)

type OrderService struct {
	q              *db.Queries
	pool           *pgxpool.Pool
	shopService    *shop.ShopService
	paymentService *payment.PaymentService
	stripeClient   *stripe.Client
}

func NewOrderService(pool *pgxpool.Pool, q *db.Queries, shopService *shop.ShopService, paymentService *payment.PaymentService, stripeClient *stripe.Client) *OrderService {
	return &OrderService{
		q:              q,
		pool:           pool,
		shopService:    shopService,
		paymentService: paymentService,
		stripeClient:   stripeClient,
	}
}
