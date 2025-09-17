package database

import (
	"context"
	"fmt"
	"log"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

// SetupDatabase initializes a PostgreSQL connection pool using pgx,
// applying connection pooling configs, timeouts, and retry logic.
func SetupDatabase(config DBConfig) (*pgxpool.Pool, error) {
	log.Println("Connecting to database...")

	poolConfig, err := pgxpool.ParseConfig(config.DB_URL)
	if err != nil {
		return nil, fmt.Errorf("failed to parse connection string: %w", err)
	}

	poolConfig.MaxConns = int32(config.MaxOpenConns)
	poolConfig.MinConns = int32(config.MaxIdleConns)
	poolConfig.MaxConnLifetime = config.ConnMaxLifetime
	poolConfig.MaxConnIdleTime = config.ConnMaxLifetime / 2

	var dbpool *pgxpool.Pool
	var lastErr error

	for attempt := 1; attempt <= config.MaxRetries; attempt++ {
		ctx, cancel := context.WithTimeout(context.Background(), config.ConnectionTimeout)

		dbpool, err = pgxpool.NewWithConfig(ctx, poolConfig)
		cancel()

		if err == nil {
			pingCtx, pingCancel := context.WithTimeout(context.Background(), config.QueryTimeout)
			err = dbpool.Ping(pingCtx)
			pingCancel()

			if err == nil {
				log.Println("Database connection established successfully")
				return dbpool, nil
			}

			dbpool.Close()
			lastErr = err
		} else {
			lastErr = err
		}

		if attempt < config.MaxRetries {
			log.Printf("Database connection attempt %d failed: %v. Retrying in %v...",
				attempt, err, config.RetryDelay)
			time.Sleep(config.RetryDelay)
		}
	}

	return nil, fmt.Errorf(
		"failed to connect to database after %d attempts: %w",
		config.MaxRetries, lastErr,
	)
}
