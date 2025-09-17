package checkout

import (
	"context"
	"fmt"
	"log"

	"github.com/stripe/stripe-go/v82"
)

// clonePaymentMethodUnattached clones a payment method to connected account without attaching to any customer
func (cs *CheckoutService) clonePaymentMethodUnattached(ctx context.Context, platformCustomerID string, paymentMethodID string, connectedAccountID string) (string, error) {
	// Clone the payment method
	clonedPMParams := &stripe.PaymentMethodCreateParams{
		PaymentMethod: stripe.String(paymentMethodID),
		Customer:      stripe.String(platformCustomerID),
		Metadata: map[string]string{
			"source_pm_id": paymentMethodID,
		},
	}
	clonedPMParams.SetStripeAccount(connectedAccountID)

	clonedPM, err := cs.stripeClient.V1PaymentMethods.Create(ctx, clonedPMParams)
	if err != nil {
		return "", fmt.Errorf("failed to clone payment method: %w", err)
	}

	log.Printf("Successfully cloned unattached payment method %s to %s on connected account %s", paymentMethodID, clonedPM.ID, connectedAccountID)
	return clonedPM.ID, nil
}
