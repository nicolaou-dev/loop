package order

import (
	"context"
	"fmt"
	"log"

	"connectrpc.com/connect"
	"github.com/google/uuid"
	"github.com/stripe/stripe-go/v82"

	orderv1 "github.com/loopmart/loopmart/api/gen/order/v1"
	"github.com/loopmart/loopmart/api/internal/shared/db"
)

func (o *OrderService) RefundOrder(
	ctx context.Context,
	req *connect.Request[orderv1.RefundOrderRequest],
) (*connect.Response[orderv1.RefundOrderResponse], error) {
	// Parse order ID
	orderID, err := uuid.Parse(req.Msg.Id)
	if err != nil {
		return nil, connect.NewError(connect.CodeInvalidArgument, fmt.Errorf("invalid order ID"))
	}

	// Get the order first
	order, err := o.q.GetOrder(ctx, orderID)
	if err != nil {
		log.Printf("Failed to get order: %v", err)
		return nil, connect.NewError(connect.CodeNotFound, fmt.Errorf("order not found"))
	}

	// Validate order can be refunded
	if order.Status == "refunded" {
		return nil, connect.NewError(connect.CodeFailedPrecondition, fmt.Errorf("order already refunded"))
	}

	if order.Status == "cancelled" {
		return nil, connect.NewError(connect.CodeFailedPrecondition, fmt.Errorf("cannot refund cancelled order"))
	}

	if order.StripePaymentIntentID == nil || *order.StripePaymentIntentID == "" {
		return nil, connect.NewError(connect.CodeFailedPrecondition, fmt.Errorf("no payment intent found for order"))
	}

	shop, err := o.shopService.GetByID(ctx, order.ShopID)
	if err != nil {
		log.Printf("Failed to get shop: %v", err)
		return nil, connect.NewError(connect.CodeNotFound, fmt.Errorf("shop not found"))
	}

	// Determine refund amount
	var refundAmountCents int64
	if req.Msg.Amount != nil {
		refundAmountCents = *req.Msg.Amount
	} else {
		refundAmountCents = order.Total
	}

	// Create refund in Stripe
	refundParams := &stripe.RefundCreateParams{
		PaymentIntent: stripe.String(*order.StripePaymentIntentID),
		Amount:        stripe.Int64(refundAmountCents),
	}

	if req.Msg.Reason != nil {
		stripeReason := convertRefundReasonToStripe(*req.Msg.Reason)
		if stripeReason != "" {
			refundParams.Reason = stripe.String(stripeReason)
		}
	}

	refundParams.SetStripeAccount(shop.ConnectAccountID)

	refund, err := o.stripeClient.V1Refunds.Create(ctx, refundParams)
	if err != nil {
		log.Printf("Failed to create refund in Stripe: %v", err)
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to process refund"))
	}

	// Update order status to refunded
	updatedOrder, err := o.q.UpdateOrderStatus(ctx, db.UpdateOrderStatusParams{
		ID:     orderID,
		Status: "refunded",
	})
	if err != nil {
		log.Printf("Failed to update order status: %v", err)
		// Note: Refund was created in Stripe but DB update failed
		// This should be handled with proper error handling/retry logic
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("refund processed but failed to update order"))
	}

	// Get order items for the response
	orderItems, err := o.q.GetOrderItems(ctx, orderID)
	if err != nil {
		log.Printf("Failed to get order items: %v", err)
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to get order items"))
	}

	// Convert back to protobuf
	orderProto := o.dbOrderToProto(updatedOrder, orderItems)

	return connect.NewResponse(&orderv1.RefundOrderResponse{
		Order:          orderProto,
		RefundId:       refund.ID,
		RefundedAmount: refundAmountCents,
	}), nil
}

// convertRefundReasonToStripe converts the protobuf RefundReason enum to Stripe's expected string values
func convertRefundReasonToStripe(reason orderv1.RefundReason) string {
	switch reason {
	case orderv1.RefundReason_REFUND_REASON_REQUESTED_BY_CUSTOMER:
		return "requested_by_customer"
	case orderv1.RefundReason_REFUND_REASON_DUPLICATE:
		return "duplicate"
	case orderv1.RefundReason_REFUND_REASON_FRAUDULENT:
		return "fraudulent"
	case orderv1.RefundReason_REFUND_REASON_UNSPECIFIED:
		return "" // No reason specified
	default:
		return ""
	}
}
