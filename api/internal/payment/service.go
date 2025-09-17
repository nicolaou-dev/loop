package payment

import (
	"github.com/loopmart/loopmart/api/gen/payment/v1/paymentv1connect"
	"github.com/loopmart/loopmart/api/internal/shared/db"
	"github.com/stripe/stripe-go/v82"
)

var _ paymentv1connect.PaymentServiceHandler = (*PaymentService)(nil)

type PaymentService struct {
	queries      *db.Queries
	stripeClient *stripe.Client
}

func NewPaymentService(queries *db.Queries, stripeClient *stripe.Client) *PaymentService {
	return &PaymentService{
		queries:      queries,
		stripeClient: stripeClient,
	}
}