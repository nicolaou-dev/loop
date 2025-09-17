package checkout

import (
	"github.com/hibiken/asynq"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/loopmart/loopmart/api/gen/checkout/v1/checkoutv1connect"
	"github.com/loopmart/loopmart/api/internal/address"
	"github.com/loopmart/loopmart/api/internal/cart"
	"github.com/loopmart/loopmart/api/internal/order"
	"github.com/loopmart/loopmart/api/internal/product"
	"github.com/loopmart/loopmart/api/internal/shared/db"
	"github.com/loopmart/loopmart/api/internal/shop"
	"github.com/loopmart/loopmart/api/internal/user"
	"github.com/stripe/stripe-go/v82"
)

var _ checkoutv1connect.CheckoutServiceHandler = (*CheckoutService)(nil)

type CheckoutService struct {
	cartService    *cart.CartService
	orderService   *order.OrderService
	productService *product.ProductService
	shopService    *shop.ShopService
	userService    *user.UserService
	addressService *address.AddressService
	stripeClient   *stripe.Client
	webhookSecret  string
	queueClient    *asynq.Client
	pool           *pgxpool.Pool
	queries        *db.Queries
}

func NewCheckoutService(
	cartService *cart.CartService,
	orderService *order.OrderService,
	productService *product.ProductService,
	shopService *shop.ShopService,
	userService *user.UserService,
	addressService *address.AddressService,
	stripeClient *stripe.Client,
	webhookSecret string,
	queueClient *asynq.Client,
	pool *pgxpool.Pool,
	queries *db.Queries,
) *CheckoutService {

	return &CheckoutService{
		cartService:    cartService,
		orderService:   orderService,
		productService: productService,
		shopService:    shopService,
		userService:    userService,
		addressService: addressService,
		stripeClient:   stripeClient,
		webhookSecret:  webhookSecret,
		queueClient:    queueClient,
		pool:           pool,
		queries:        queries,
	}
}
