package order

import (
	"context"
	"fmt"

	"connectrpc.com/connect"
	"github.com/google/uuid"
	orderv1 "github.com/loopmart/loopmart/api/gen/order/v1"
	"github.com/loopmart/loopmart/api/internal/middleware"
	"github.com/loopmart/loopmart/api/internal/shared/db"
)

func (o *OrderService) ListUserOrders(
	ctx context.Context,
	req *connect.Request[orderv1.ListUserOrdersRequest],
) (*connect.Response[orderv1.ListUserOrdersResponse], error) {
	authCtx, err := middleware.GetAuthContext(ctx)
	if err != nil {
		return nil, connect.NewError(connect.CodeUnauthenticated, err)
	}

	offset := (req.Msg.Page - 1) * req.Msg.PageSize
	orders, err := o.q.ListOrdersByUser(ctx, db.ListOrdersByUserParams{
		UserID: authCtx.User.Id,
		Limit:  req.Msg.PageSize,
		Offset: offset,
	})
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to list user orders: %w", err))
	}

	totalCount, err := o.q.CountOrdersByUser(ctx, authCtx.User.Id)
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to count user orders: %w", err))
	}

	orderIDs := make([]uuid.UUID, len(orders))
	for i, o := range orders {
		orderIDs[i] = o.ID
	}

	items, err := o.q.GetItemsByOrderIDs(ctx, orderIDs)
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to get order items: %w", err))
	}

	itemMap := make(map[uuid.UUID][]db.OrderItem)
	for _, it := range items {
		itemMap[it.OrderID] = append(itemMap[it.OrderID], it)
	}

	protoOrders := make([]*orderv1.Order, len(orders))
	for i, order := range orders {
		protoOrders[i] = o.dbOrderToProto(order, itemMap[order.ID])
	}

	return connect.NewResponse(&orderv1.ListUserOrdersResponse{
		Orders:     protoOrders,
		TotalCount: int32(totalCount),
		Page:       req.Msg.Page,
		PageSize:   req.Msg.PageSize,
	}), nil
}
