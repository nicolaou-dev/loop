package database

import "time"

// DBConfig holds database configuration
type DBConfig struct {
	// Connection string for database
	DB_URL string `envconfig:"DATABASE_URL" required:"true"`
	
	// Connection pool settings
	MaxOpenConns    int           `envconfig:"DB_MAX_OPEN_CONNS" default:"25"`
	MaxIdleConns    int           `envconfig:"DB_MAX_IDLE_CONNS" default:"10"`
	ConnMaxLifetime time.Duration `envconfig:"DB_CONN_MAX_LIFETIME" default:"15m"`
	
	// Query timeout settings
	QueryTimeout       time.Duration `envconfig:"DB_QUERY_TIMEOUT" default:"10s"`
	ConnectionTimeout  time.Duration `envconfig:"DB_CONNECTION_TIMEOUT" default:"10s"`
	
	// Retry settings for connection
	MaxRetries     int           `envconfig:"DB_MAX_RETRIES" default:"5"`
	RetryDelay     time.Duration `envconfig:"DB_RETRY_DELAY" default:"1s"`
}
