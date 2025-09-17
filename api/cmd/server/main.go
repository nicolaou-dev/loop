package main

import (
	"log"

	"github.com/cloudinary/cloudinary-go/v2"
	"github.com/hibiken/asynq"
	embeddedFS "github.com/loopmart/loopmart/api"
	"github.com/loopmart/loopmart/api/internal/address"
	"github.com/loopmart/loopmart/api/internal/cart"
	"github.com/loopmart/loopmart/api/internal/checkout"
	"github.com/loopmart/loopmart/api/internal/checkout/jobs"
	"github.com/loopmart/loopmart/api/internal/checkout/worker"
	"github.com/loopmart/loopmart/api/internal/connect_account"
	"github.com/loopmart/loopmart/api/internal/finance"
	"github.com/loopmart/loopmart/api/internal/notification"
	"github.com/loopmart/loopmart/api/internal/order"
	"github.com/loopmart/loopmart/api/internal/payment"
	"github.com/loopmart/loopmart/api/internal/product"
	"github.com/loopmart/loopmart/api/internal/server"
	"github.com/loopmart/loopmart/api/internal/shop"
	"github.com/loopmart/loopmart/api/internal/user"
	"github.com/loopmart/loopmart/api/internal/shared/config"
	"github.com/loopmart/loopmart/api/internal/shared/db"
	"github.com/stripe/stripe-go/v82"
	"github.com/loopmart/loopmart/pkg/database"
	"github.com/loopmart/loopmart/pkg/serverutils"
	"github.com/redis/go-redis/v9"
)

func main() {
	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("failed to load config: %v", err)
	}

	if err := database.RunMigrations(
		cfg.DB.DB_URL,
		embeddedFS.MigrationFiles,
		"internal/shared/db/migrations",
	); err != nil {
		log.Fatalf("failed to run migrations: %v", err)
	}

	dbpool, err := database.SetupDatabase(cfg.DB)
	if err != nil {
		log.Fatalf("failed to setup database: %v", err)
	}
	defer dbpool.Close()

	sc := stripe.NewClient(cfg.Stripe.StripeAPIKey)
	queries := db.New(dbpool)

	cld, err := cloudinary.NewFromURL(cfg.Product.CloudinaryURL)
	if err != nil {
		log.Fatalf("failed to initialize Cloudinary: %v", err)
	}

	opt, err := redis.ParseURL(cfg.Product.RedisURL)
	if err != nil {
		log.Fatalf("failed to parse Redis URL: %v", err)
	}

	rdb := redis.NewClient(opt)

	redisOpt := asynq.RedisClientOpt{
		Addr:     cfg.Checkout.RedisAddr,
		Password: cfg.Checkout.RedisPassword,
		Username: cfg.Checkout.RedisUsername,
	}

	queueClient := asynq.NewClient(redisOpt)
	defer queueClient.Close()

	connectAccountService := connectaccount.NewService(sc)
	shopService := shop.NewShopService(queries, connectAccountService, sc)
	productService := product.NewProductService(dbpool, queries, sc, cld, shopService)
	paymentService := payment.NewPaymentService(queries, sc)
	orderService := order.NewOrderService(dbpool, queries, shopService, paymentService, sc)
	cartService := cart.NewCartService(rdb, productService, shopService)
	notificationService := notification.NewNotificationService(&cfg.Notification)
	userService := user.NewUserService(dbpool, sc)
	addressService := address.NewAddressService(queries)
	financeService := finance.NewFinanceService(sc, shopService)
	checkoutService := checkout.NewCheckoutService(cartService, orderService, productService, shopService, userService, addressService, sc, cfg.Stripe.StripeWebhookSecret, queueClient, dbpool, queries)

	checkoutWorker := jobs.NewCheckoutWorker(checkoutService)
	asynqServer := worker.NewServer(redisOpt, checkoutWorker)
	defer asynqServer.Shutdown()

	srv := server.NewServer(
		productService,
		orderService,
		cartService,
		checkoutService,
		shopService,
		paymentService,
		financeService,
		notificationService,
		connectAccountService,
		userService,
		addressService,
		cfg,
	)
	if err := serverutils.StartServer(srv); err != nil {
		log.Fatalf("Server encountered an error: %v", err)
	}

}
