package order

import (
	"context"
	"errors"
	"fmt"

	"connectrpc.com/connect"
	"github.com/google/uuid"
	orderv1 "github.com/loopmart/loopmart/api/gen/order/v1"
	"github.com/loopmart/loopmart/api/internal/shared/db"
)

func (o *OrderService) UpdateOrderStatus(
	ctx context.Context,
	req *connect.Request[orderv1.UpdateOrderStatusRequest],
) (*connect.Response[orderv1.UpdateOrderStatusResponse], error) {
	orderID, err := uuid.Parse(req.Msg.Id)
	if err != nil {
		return nil, connect.NewError(connect.CodeInvalidArgument, fmt.Errorf("invalid order ID: %w", err))
	}

	// Only allow fulfilled/unfulfilled status changes
	var statusStr string
	switch req.Msg.Status {
	case orderv1.OrderStatus_ORDER_STATUS_UNFULFILLED:
		statusStr = "unfulfilled"
	case orderv1.OrderStatus_ORDER_STATUS_FULFILLED:
		statusStr = "fulfilled"
	default:
		return nil, connect.NewError(connect.CodeInvalidArgument, errors.New("only fulfilled and unfulfilled status changes are allowed"))
	}

	// Update the order status and get the updated order
	order, err := o.q.UpdateOrderStatus(ctx, db.UpdateOrderStatusParams{
		ID:     orderID,
		Status: statusStr,
	})
	if err != nil {
		return nil, connect.NewError(connect.CodeNotFound, fmt.Errorf("failed to update order status: %w", err))
	}

	// Get the order items
	items, err := o.q.GetOrderItems(ctx, order.ID)
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to get order items: %w", err))
	}

	return connect.NewResponse(&orderv1.UpdateOrderStatusResponse{
		Order: o.dbOrderToProto(order, items),
	}), nil
}
