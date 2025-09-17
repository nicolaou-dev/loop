package order

import (
	"context"
	"fmt"

	"connectrpc.com/connect"
	"github.com/google/uuid"
	orderv1 "github.com/loopmart/loopmart/api/gen/order/v1"
)

func (o *OrderService) GetOrder(
	ctx context.Context,
	req *connect.Request[orderv1.GetOrderRequest],
) (*connect.Response[orderv1.GetOrderResponse], error) {
	orderID, err := uuid.Parse(req.Msg.Id)
	if err != nil {
		return nil, connect.NewError(connect.CodeInvalidArgument, fmt.Errorf("invalid order ID: %w", err))
	}

	order, err := o.q.GetOrder(ctx, orderID)
	if err != nil {
		return nil, connect.NewError(connect.CodeNotFound, fmt.Errorf("order not found: %w", err))
	}

	items, err := o.q.GetOrderItems(ctx, order.ID)
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to get order items: %w", err))
	}

	return connect.NewResponse(&orderv1.GetOrderResponse{
		Order: o.dbOrderToProto(order, items),
	}), nil
}
