package api

import "embed"

//go:embed internal/shared/db/migrations
var MigrationFiles embed.FS

//go:embed policies
var PolicyFiles embed.FS