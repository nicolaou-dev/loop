package testhelpers

import (
	"context"
	"embed"
	"time"

	"github.com/loopmart/loopmart/pkg/database"
	"github.com/testcontainers/testcontainers-go"
	"github.com/testcontainers/testcontainers-go/modules/postgres"
	"github.com/testcontainers/testcontainers-go/wait"
)

type PostgresContainer struct {
	*postgres.PostgresContainer
	ConnectionString string
}

func CreatePostgresContainer(
	ctx context.Context,
	migrationFiles embed.FS,
	migrationPath string,
) (*PostgresContainer, error) {
	pgContainer, err := postgres.Run(ctx,
		"postgres:17.4-alpine",
		postgres.WithDatabase("loopmart-test-db"),
		postgres.WithUsername("postgres"),
		postgres.WithPassword("postgres"),
		testcontainers.WithWaitStrategy(
			wait.ForLog("database system is ready to accept connections").
				WithOccurrence(2).WithStartupTimeout(5*time.Second)),
	)
	if err != nil {
		return nil, err
	}
	connStr, err := pgContainer.ConnectionString(ctx, "sslmode=disable")
	if err != nil {
		return nil, err
	}

	database.RunMigrations(connStr, migrationFiles, migrationPath)

	return &PostgresContainer{
		PostgresContainer: pgContainer,
		ConnectionString:  connStr,
	}, nil
}
