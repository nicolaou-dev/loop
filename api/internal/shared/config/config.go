package config

import (
	"github.com/kelseyhightower/envconfig"
	"github.com/loopmart/loopmart/pkg/database"
)

type CheckoutConfig struct {
	RedisAddr     string `envconfig:"REDIS_ADDR" required:"true"`
	RedisPassword string `envconfig:"REDIS_PASSWORD" required:"true"`
	RedisUsername string `envconfig:"REDIS_USERNAME" required:"true"`
}

type ProductConfig struct {
	RedisURL     string `envconfig:"REDIS_URL" required:"true"`
	CloudinaryURL string `envconfig:"CLOUDINARY_URL" required:"true"`
}

type Stripe struct {
	StripeAPIKey        string `envconfig:"STRIPE_API_KEY" required:"true"`
	StripeWebhookSecret string `envconfig:"STRIPE_WEBHOOK_SECRET" required:"true"`
}

type AuthConfig struct {
	ServiceURL string `envconfig:"AUTH_SERVICE_URL" required:"true"`
}

type NotificationConfig struct {
	MailgunDomain string `envconfig:"MAILGUN_DOMAIN" required:"true"`
	MailgunAPIKey string `envconfig:"MAILGUN_API_KEY" required:"true"`
}

type AppConfig struct {
	Port         string `envconfig:"PORT" default:"8080"`
	Auth         AuthConfig
	Checkout     CheckoutConfig
	Product      ProductConfig
	Notification NotificationConfig
	DB           database.DBConfig
	Stripe       Stripe
}

func Load() (*AppConfig, error) {
	var cfg AppConfig
	err := envconfig.Process("", &cfg)
	return &cfg, err
}
