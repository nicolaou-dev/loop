package serverutils

import (
	"context"
	"fmt"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"
)

// StartServer runs an HTTP server and shuts it down gracefully on SIGINT/SIGTERM.
// It returns any startup or shutdown errors to be handled by the caller.
func StartServer(srv *http.Server) error {
	idleConnsClosed := make(chan struct{})

	go func() {
		sigCh := make(chan os.Signal, 1)
		signal.Notify(sigCh, syscall.SIGINT, syscall.SIGTERM)
		sig := <-sigCh

		fmt.Printf("Received signal %s. Shutting down...\n", sig)

		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()

		if err := srv.Shutdown(ctx); err != nil {
			fmt.Printf("HTTP shutdown error: %v\n", err)
		}
		close(idleConnsClosed)
	}()

	fmt.Printf("Starting server on %s\n", srv.Addr)

	if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
		return fmt.Errorf("server failed: %w", err)
	}

	<-idleConnsClosed
	fmt.Println("Server shutdown complete")
	return nil
}
