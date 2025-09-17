package order

import (
	"context"
	"database/sql"
	"errors"

	"connectrpc.com/connect"
	orderv1 "github.com/loopmart/loopmart/api/gen/order/v1"
)

func (s *OrderService) GetOrderByCheckoutID(ctx context.Context, req *connect.Request[orderv1.GetOrderByCheckoutIDRequest]) (*connect.Response[orderv1.GetOrderByCheckoutIDResponse], error) {
	// Validate request
	if req.Msg.CheckoutSessionId == "" {
		return nil, connect.NewError(connect.CodeInvalidArgument, errors.New("checkout session ID is required"))
	}

	// Get order by checkout session ID
	order, err := s.q.GetOrderByCheckoutSessionID(ctx, req.Msg.CheckoutSessionId)
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, connect.NewError(connect.CodeNotFound, errors.New("order not found"))
		}
		return nil, connect.NewError(connect.CodeInternal, err)
	}

	// Get order items
	items, err := s.q.GetOrderItems(ctx, order.ID)
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, err)
	}

	// Convert to proto using existing mapper
	protoOrder := s.dbOrderToProto(order, items)

	return connect.NewResponse(&orderv1.GetOrderByCheckoutIDResponse{
		Order: protoOrder,
	}), nil
}

