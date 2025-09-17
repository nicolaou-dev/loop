package order

import (
	"context"
	"fmt"

	"connectrpc.com/connect"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	orderv1 "github.com/loopmart/loopmart/api/gen/order/v1"
	paymentv1 "github.com/loopmart/loopmart/api/gen/payment/v1"
	"github.com/loopmart/loopmart/api/internal/shared/db"
	"github.com/loopmart/loopmart/api/internal/shared/utils"
)

func (o *OrderService) CreateOrder(
	ctx context.Context,
	req *connect.Request[orderv1.CreateOrderRequest],
) (*connect.Response[orderv1.CreateOrderResponse], error) {
	tx, err := o.pool.BeginTx(ctx, pgx.TxOptions{})
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to start transaction: %w", err))
	}
	qtx := o.q.WithTx(tx)

	// Fetch payment method details if payment_method_id is provided
	var paymentMethod *paymentv1.PaymentMethod
	if req.Msg.PaymentMethodId != nil && *req.Msg.PaymentMethodId != "" {
		pmResp, err := o.paymentService.GetPaymentMethod(ctx, &connect.Request[paymentv1.GetPaymentMethodRequest]{
			Msg: &paymentv1.GetPaymentMethodRequest{
				PaymentMethodId: *req.Msg.PaymentMethodId,
			},
		})
		if err != nil {
			tx.Rollback(ctx)
			return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to fetch payment method: %w", err))
		}
		paymentMethod = pmResp.Msg.PaymentMethod
	}

	// Prepare payment method data
	var paymentMethodID, cardBrand, cardLast4, cardFunding *string
	var cardExpMonth, cardExpYear *int32
	if paymentMethod != nil {
		paymentMethodID = &paymentMethod.Id
		cardBrand = &paymentMethod.Brand
		cardLast4 = &paymentMethod.Last4
		cardExpMonth = &paymentMethod.ExpMonth
		cardExpYear = &paymentMethod.ExpYear
		if paymentMethod.Funding != nil {
			cardFunding = paymentMethod.Funding
		}
	}

	// Try to create order - let database handle uniqueness
	order, err := qtx.CreateOrder(ctx, db.CreateOrderParams{
		ShopID:                    req.Msg.ShopId,
		ShopSlug:                  req.Msg.ShopSlug,
		ShopName:                  req.Msg.ShopName,
		CheckoutSessionID:         req.Msg.CheckoutSessionId,
		StripePaymentIntentID:     &req.Msg.StripePaymentIntentId,
		UserID:                    req.Msg.UserId,
		Status:                    "unfulfilled",
		CustomerEmail:             req.Msg.Customer.Email,
		CustomerName:              req.Msg.Customer.Name,
		ShippingAddressLine1:      &req.Msg.Customer.ShippingAddress.Line1,
		ShippingAddressLine2:      &req.Msg.Customer.ShippingAddress.Line2,
		ShippingAddressCity:       &req.Msg.Customer.ShippingAddress.City,
		ShippingAddressPostalCode: &req.Msg.Customer.ShippingAddress.PostalCode,
		ShippingAddressCountry:    &req.Msg.Customer.ShippingAddress.Country,
		Subtotal:                  req.Msg.Subtotal,
		Total:                     req.Msg.Total,
		PaymentMethodID:           paymentMethodID,
		CardBrand:                 cardBrand,
		CardLast4:                 cardLast4,
		CardExpMonth:              cardExpMonth,
		CardExpYear:               cardExpYear,
		CardFunding:               cardFunding,
	})
	if err != nil {
		// Check if it's a unique constraint violation
		if pgErr, ok := err.(*pgconn.PgError); ok && pgErr.Code == "23505" {
			tx.Rollback(ctx)
			// Unique constraint violation - order already exists, fetch and return it
			existingOrder, fetchErr := o.GetOrderByCheckoutID(ctx, &connect.Request[orderv1.GetOrderByCheckoutIDRequest]{
				Msg: &orderv1.GetOrderByCheckoutIDRequest{
					CheckoutSessionId: req.Msg.CheckoutSessionId,
				},
			})
			if fetchErr != nil {
				return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("order exists but failed to fetch: %w", fetchErr))
			}
			return connect.NewResponse(&orderv1.CreateOrderResponse{
				Order: existingOrder.Msg.Order,
			}), nil
		}
		tx.Rollback(ctx)
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to create order: %w", err))
	}

	// Create order items
	var dbItems []db.OrderItem
	for _, item := range req.Msg.Items {
		productUUID, err := uuid.Parse(item.ProductId)
		if err != nil {
			return nil, connect.NewError(connect.CodeInvalidArgument, fmt.Errorf("invalid product_id: %w", err))
		}

		variantUUID, err := uuid.Parse(item.VariantId)
		if err != nil {
			return nil, connect.NewError(connect.CodeInvalidArgument, fmt.Errorf("invalid variant_id: %w", err))
		}

		// Convert selected options to JSON
		selectedOptionsJSON, err := utils.OrderSelectedOptionsToJSON(item.SelectedOptions)
		if err != nil {
			return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to convert selected options: %w", err))
		}

		dbItem, err := qtx.CreateOrderItem(ctx, db.CreateOrderItemParams{
			OrderID:         order.ID,
			ProductID:       productUUID,
			VariantID:       variantUUID,
			ProductName:     item.ProductName,
			Quantity:        item.Quantity,
			UnitPrice:       item.UnitPrice,
			TotalPrice:      item.TotalPrice,
			ImageUrl:        &item.ImageUrl,
			SelectedOptions: selectedOptionsJSON,
		})
		if err != nil {
			tx.Rollback(ctx)
			return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to create order item: %w", err))
		}
		dbItems = append(dbItems, dbItem)
	}

	if err := tx.Commit(ctx); err != nil {
		tx.Rollback(ctx)
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to commit transaction: %w", err))
	}

	return connect.NewResponse(&orderv1.CreateOrderResponse{
		Order: o.dbOrderToProto(order, dbItems),
	}), nil
}
