package checkout

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"time"

	"connectrpc.com/connect"
	"github.com/hibiken/asynq"
	checkoutv1 "github.com/loopmart/loopmart/api/gen/checkout/v1"
	"github.com/loopmart/loopmart/api/internal/checkout/jobs"
	"github.com/stripe/stripe-go/v82"
	"github.com/stripe/stripe-go/v82/webhook"
)

func (cs *CheckoutService) HandleStripeWebhook(
	ctx context.Context,
	req *connect.Request[checkoutv1.HandleStripeWebhookRequest],
) (*connect.Response[checkoutv1.HandleStripeWebhookResponse], error) {
	event, err := webhook.ConstructEvent(req.Msg.Payload, req.Msg.Signature, cs.webhookSecret)
	if err != nil {
		return nil, connect.NewError(connect.CodeInvalidArgument, fmt.Errorf("invalid webhook signature: %w", err))
	}

	switch event.Type {
	case stripe.EventTypeSetupIntentSucceeded:
		log.Printf("Setup intent succeeded event: %s", event.ID)
		return connect.NewResponse(&checkoutv1.HandleStripeWebhookResponse{
			Processed: true,
		}), nil
	case stripe.EventTypePaymentIntentSucceeded:
		var paymentIntent stripe.PaymentIntent
		if err := json.Unmarshal(event.Data.Raw, &paymentIntent); err != nil {
			return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to unmarshal payment intent: %w", err))
		}

		connectedAccountID := event.Account
		if connectedAccountID == "" {
			return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("connected account ID not found in webhook event"))
		}

		// Extract checkout session ID from metadata
		checkoutSessionID, ok := paymentIntent.Metadata["checkout_session_id"]
		if !ok || checkoutSessionID == "" {
			log.Printf("Payment intent %s has no checkout_session_id in metadata, skipping", paymentIntent.ID)
			return connect.NewResponse(&checkoutv1.HandleStripeWebhookResponse{
				Processed: true,
			}), nil
		}

		payload, err := jobs.NewProcessCheckoutSessionTask(checkoutSessionID, connectedAccountID)
		if err != nil {
			return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to create task: %w", err))
		}

		payloadBytes, err := json.Marshal(payload)
		if err != nil {
			return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to marshal payload: %w", err))
		}

		task := asynq.NewTask(jobs.TypeProcessCheckoutSession, payloadBytes, asynq.MaxRetry(3), asynq.Unique(30*time.Minute))
		if _, err := cs.queueClient.Enqueue(task); err != nil {
			return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to enqueue task: %w", err))
		}

		log.Printf("enqueued checkout session processing for checkout: %s (payment intent: %s)", checkoutSessionID, paymentIntent.ID)
	default:
		log.Printf("Unhandled event type: %s", event.Type)
	}

	return connect.NewResponse(&checkoutv1.HandleStripeWebhookResponse{
		Processed: true,
	}), nil
}
