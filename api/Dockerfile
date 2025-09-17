# --- Build Stage ---
FROM golang:1.24 AS builder

# Set root of the monorepo as workdir
WORKDIR /repo

# Copy entire monorepo to have access to pkg/
COPY . .

# Move into the api directory
WORKDIR /repo/api

# Download dependencies for this module
RUN go mod download

# Build the binary
RUN CGO_ENABLED=0 GOOS=linux go build -o /app/api ./cmd/server

# --- Final Stage ---
FROM gcr.io/distroless/static:nonroot

WORKDIR /app

# Copy built binary
COPY --from=builder /app/api .

ENTRYPOINT ["/app/api"]