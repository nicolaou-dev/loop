package jobs

import (
	"context"
	"encoding/json"
	"fmt"
	"log"

	"connectrpc.com/connect"
	"github.com/hibiken/asynq"
	checkoutv1 "github.com/loopmart/loopmart/api/gen/checkout/v1"
)

type CheckoutWorker struct {
	checkoutService CheckoutSessionHandler
}

type CheckoutSessionHandler interface {
	FulfillCheckout(ctx context.Context, req *connect.Request[checkoutv1.FulfillCheckoutRequest]) (*connect.Response[checkoutv1.FulfillCheckoutResponse], error)
}

func NewCheckoutWorker(checkoutService CheckoutSessionHandler) *CheckoutWorker {
	return &CheckoutWorker{
		checkoutService: checkoutService,
	}
}

func (w *CheckoutWorker) ProcessTask(ctx context.Context, t *asynq.Task) error {
	switch t.Type() {
	case TypeProcessCheckoutSession:
		return w.handleProcessCheckoutSession(ctx, t)
	default:
		return fmt.Errorf("unexpected task type: %s", t.Type())
	}
}

func (w *CheckoutWorker) handleProcessCheckoutSession(ctx context.Context, t *asynq.Task) error {
	var payload ProcessCheckoutSessionPayload
	if err := json.Unmarshal(t.Payload(), &payload); err != nil {
		return fmt.Errorf("failed to unmarshal payload: %w", err)
	}

	log.Printf("processing checkout session: %s", payload.SessionID)

	// Fulfill the checkout (create order)
	fulfillReq := connect.NewRequest(&checkoutv1.FulfillCheckoutRequest{
		CheckoutId: payload.SessionID,
	})

	fulfillResp, err := w.checkoutService.FulfillCheckout(ctx, fulfillReq)
	if err != nil {
		return fmt.Errorf("failed to fulfill checkout: %w", err)
	}

	if !fulfillResp.Msg.Success {
		return fmt.Errorf("checkout fulfillment failed: %s", fulfillResp.Msg.Message)
	}

	log.Printf("successfully processed checkout session %s, created order %s", payload.SessionID, fulfillResp.Msg.OrderId)
	return nil
}
