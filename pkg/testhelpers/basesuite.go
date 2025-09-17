package testhelpers

import (
	"context"
	"embed"
	"log"
	"strings"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/stretchr/testify/suite"
)

type BaseTestSuite struct {
	suite.Suite
	PgContainer *PostgresContainer
	DBPool      *pgxpool.Pool
	Ctx         context.Context

	TablesToTruncate []string
}

func (suite *BaseTestSuite) SetupSuite(migrationFiles embed.FS, migrationPath string) {
	suite.Ctx = context.Background()

	container, err := CreatePostgresContainer(suite.Ctx, migrationFiles, migrationPath)
	if err != nil {
		log.Fatalf("failed to create container: %v", err)
	}
	suite.PgContainer = container

	dbpool, err := pgxpool.New(suite.Ctx, suite.PgContainer.ConnectionString)
	if err != nil {
		log.Fatalf("failed to connect to db: %v", err)
	}
	suite.DBPool = dbpool
}

func (suite *BaseTestSuite) SetupTest() {
	suite.truncateAllTables()
}

func (suite *BaseTestSuite) TearDownSuite() {
	if err := suite.PgContainer.Terminate(suite.Ctx); err != nil {
		log.Fatalf("failed to terminate container: %v", err)
	}
}

func (suite *BaseTestSuite) truncateAllTables() {
	if len(suite.TablesToTruncate) == 0 {
		return
	}

	query := "TRUNCATE TABLE " + strings.Join(suite.TablesToTruncate, ", ") + " RESTART IDENTITY CASCADE"
	_, err := suite.DBPool.Exec(suite.Ctx, query)
	if err != nil {
		log.Fatalf("failed to truncate tables: %v", err)
	}
}
