package order

import (
	"context"
	"errors"
	"fmt"

	"connectrpc.com/connect"
	"github.com/google/uuid"
	orderv1 "github.com/loopmart/loopmart/api/gen/order/v1"
	shopv1 "github.com/loopmart/loopmart/api/gen/shop/v1"
	"github.com/loopmart/loopmart/api/internal/shared/db"
)

func (o *OrderService) ListOrders(
	ctx context.Context,
	req *connect.Request[orderv1.ListOrdersRequest],
) (*connect.Response[orderv1.ListOrdersResponse], error) {
	shopSlug := req.Header().Get("X-Shop-Slug")
	if shopSlug == "" {
		return nil, connect.NewError(connect.CodeInvalidArgument, errors.New("shop slug required"))
	}

	// Fetch shop details using shop service
	shopReq := connect.NewRequest(&shopv1.GetRequest{
		Slug: shopSlug,
	})
	shopResp, err := o.shopService.Get(ctx, shopReq)
	if err != nil {
		return nil, connect.NewError(connect.CodeNotFound, errors.New("shop not found"))
	}

	offset := (req.Msg.Page - 1) * req.Msg.PageSize
	orders, err := o.q.ListOrdersByShop(ctx, db.ListOrdersByShopParams{
		ShopID: shopResp.Msg.Shop.Id,
		Limit:  req.Msg.PageSize,
		Offset: offset,
	})
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to list orders: %w", err))
	}

	totalCount, err := o.q.CountOrdersByShop(ctx, shopResp.Msg.Shop.Id)
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to count orders: %w", err))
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

	return connect.NewResponse(&orderv1.ListOrdersResponse{
		Orders:     protoOrders,
		TotalCount: int32(totalCount),
		Page:       req.Msg.Page,
		PageSize:   req.Msg.PageSize,
	}), nil
}
