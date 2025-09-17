package server

import (
	"fmt"
	"io"
	"log"
	"net/http"
	"os"

	connectcors "connectrpc.com/cors"

	"connectrpc.com/connect"
	"connectrpc.com/validate"
	"github.com/loopmart/loopmart/api/gen/cart/v1/cartv1connect"
	checkoutv1 "github.com/loopmart/loopmart/api/gen/checkout/v1"
	"github.com/loopmart/loopmart/api/gen/checkout/v1/checkoutv1connect"
	"github.com/loopmart/loopmart/api/gen/finance/v1/financev1connect"
	"github.com/loopmart/loopmart/api/gen/notification/v1/notificationv1connect"
	"github.com/loopmart/loopmart/api/gen/order/v1/orderv1connect"
	"github.com/loopmart/loopmart/api/gen/payment/v1/paymentv1connect"
	"github.com/loopmart/loopmart/api/gen/product/v1/productv1connect"
	"github.com/loopmart/loopmart/api/gen/shop/v1/shopv1connect"
	"github.com/loopmart/loopmart/api/gen/connect_account/v1/connect_accountv1connect"
	"github.com/loopmart/loopmart/api/gen/user/v1/userv1connect"
	"github.com/loopmart/loopmart/api/gen/address/v1/addressv1connect"
	"github.com/loopmart/loopmart/api/internal/address"
	"github.com/loopmart/loopmart/api/internal/cart"
	"github.com/loopmart/loopmart/api/internal/checkout"
	"github.com/loopmart/loopmart/api/internal/connect_account"
	"github.com/loopmart/loopmart/api/internal/finance"
	"github.com/loopmart/loopmart/api/internal/middleware"
	"github.com/loopmart/loopmart/api/internal/notification"
	"github.com/loopmart/loopmart/api/internal/order"
	"github.com/loopmart/loopmart/api/internal/payment"
	"github.com/loopmart/loopmart/api/internal/product"
	"github.com/loopmart/loopmart/api/internal/shop"
	"github.com/loopmart/loopmart/api/internal/user"
	"github.com/loopmart/loopmart/api/internal/shared/config"
	"github.com/rs/cors"
	"golang.org/x/net/http2"
	"golang.org/x/net/http2/h2c"
)

func NewServer(
	productService *product.ProductService,
	orderService *order.OrderService,
	cartService *cart.CartService,
	checkoutService *checkout.CheckoutService,
	shopService *shop.ShopService,
	paymentService *payment.PaymentService,
	financeService *finance.FinanceService,
	notificationService *notification.NotificationService,
	connectAccountService *connectaccount.Service,
	userService *user.UserService,
	addressService *address.AddressService,
	cfg *config.AppConfig,
) *http.Server {

	mux := http.NewServeMux()

	validateInterceptor, err := validate.NewInterceptor()

	if err != nil {
		log.Fatalf("failed to create validation interceptor: %v", err)
	}

	authInterceptor := middleware.ConnectAuthMiddleware(cfg.Auth.ServiceURL, userService)

	opaMiddleware, err := middleware.NewOPAMiddleware(shopService)
	if err != nil {
		log.Fatalf("failed to initialize OPA middleware: %v", err)
	}
	opaInterceptor := opaMiddleware.ConnectOPAMiddleware()

	interceptors := connect.WithInterceptors(authInterceptor, opaInterceptor, validateInterceptor)

	mux.Handle(productv1connect.NewProductServiceHandler(productService, interceptors))
	mux.Handle(checkoutv1connect.NewCheckoutServiceHandler(checkoutService, interceptors))
	mux.Handle(cartv1connect.NewCartServiceHandler(cartService, interceptors))
	mux.Handle(orderv1connect.NewOrderServiceHandler(orderService, interceptors))
	mux.Handle(shopv1connect.NewShopServiceHandler(shopService, interceptors))
	mux.Handle(paymentv1connect.NewPaymentServiceHandler(paymentService, interceptors))
	mux.Handle(financev1connect.NewFinanceServiceHandler(financeService, interceptors))
	mux.Handle(notificationv1connect.NewNotificationServiceHandler(notificationService, interceptors))
	mux.Handle(connect_accountv1connect.NewConnectAccountServiceHandler(connectAccountService, interceptors))
	mux.Handle(userv1connect.NewUserServiceHandler(userService, interceptors))
	mux.Handle(addressv1connect.NewAddressServiceHandler(addressService, interceptors))
	mux.Handle("/webhook", WebhookHTTPHandler(checkoutService))

	c := cors.New(cors.Options{
		AllowedOrigins:   []string{"http://localhost:3000"},
		AllowedMethods:   connectcors.AllowedMethods(),
		AllowedHeaders:   append(connectcors.AllowedHeaders(), "X-Shop-Slug"),
		ExposedHeaders:   connectcors.ExposedHeaders(),
		AllowCredentials: true,
	})

	h2cHandler := h2c.NewHandler(mux, &http2.Server{})
	corsHandler := c.Handler(h2cHandler)

	return &http.Server{
		Addr:    "[::]:" + cfg.Port, // Use ipv6 syntax - needed for railway
		Handler: corsHandler,
	}
}

func WebhookHTTPHandler(svc *checkout.CheckoutService) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		const MaxBodyBytes = int64(65536)
		r.Body = http.MaxBytesReader(w, r.Body, MaxBodyBytes)
		body, err := io.ReadAll(r.Body)
		if err != nil {
			fmt.Fprintf(os.Stderr, "Error reading request body: %v\n", err)
			http.Error(w, "could not read request body", http.StatusServiceUnavailable)
			return
		}

		sig := r.Header.Get("Stripe-Signature")
		req := connect.NewRequest(&checkoutv1.HandleStripeWebhookRequest{
			Payload:   body,
			Signature: sig,
		})

		_, err = svc.HandleStripeWebhook(r.Context(), req)
		if err != nil {
			log.Printf("error handling webhook: %v", err)
			http.Error(w, "failed to handle webhook", http.StatusInternalServerError)
			return
		}
		w.WriteHeader(http.StatusOK)
	})
}
