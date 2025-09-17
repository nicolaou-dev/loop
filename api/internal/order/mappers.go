package order

import (
	"strings"
	"time"

	orderv1 "github.com/loopmart/loopmart/api/gen/order/v1"
	"github.com/loopmart/loopmart/api/internal/shared/db"
	"github.com/loopmart/loopmart/api/internal/shared/utils"
)

func (o *OrderService) dbOrderToProto(order db.Order, items []db.OrderItem) *orderv1.Order {
	protoItems := make([]*orderv1.OrderItem, len(items))
	for i, item := range items {
		imageUrl := ""
		if item.ImageUrl != nil {
			imageUrl = *item.ImageUrl
		}
		
		// Convert JSON selected options to proto format
		var selectedOptions []*orderv1.SelectedOption
		if item.SelectedOptions != nil {
			protoOptions, err := utils.JSONToSelectedOptions(item.SelectedOptions)
			if err == nil {
				selectedOptions = make([]*orderv1.SelectedOption, len(protoOptions))
				for j, opt := range protoOptions {
					selectedOptions[j] = &orderv1.SelectedOption{
						Name:  opt.Name,
						Value: opt.Value,
					}
				}
			}
		}
		
		protoItems[i] = &orderv1.OrderItem{
			ProductId:       item.ProductID.String(),
			VariantId:       item.VariantID.String(),
			ProductName:     item.ProductName,
			SelectedOptions: selectedOptions,
			Quantity:        item.Quantity,
			UnitPrice:       item.UnitPrice,
			TotalPrice:      item.TotalPrice,
			ImageUrl:        imageUrl,
		}
	}

	return &orderv1.Order{
		Id:                    order.ID.String(),
		ShopId:                order.ShopID,
		ShopName:              order.ShopName,
		ShopSlug:              order.ShopSlug,
		CheckoutSessionId:     order.CheckoutSessionID,
		StripePaymentIntentId: *order.StripePaymentIntentID,
		UserId:                order.UserID,
		Status:                o.dbStatusToProto(order.Status),
		Customer:              o.dbCustomerToProto(order),
		Items:                 protoItems,
		Subtotal:              order.Subtotal,
		Total:                 order.Total,
		CreatedAt:             order.CreatedAt.Time.Format(time.RFC3339),
		UpdatedAt:             order.UpdatedAt.Time.Format(time.RFC3339),
		PaymentInfo:           o.dbPaymentInfoToProto(order),
	}
}

func (s *OrderService) dbStatusToProto(status string) orderv1.OrderStatus {
	switch strings.ToLower(status) {
	case "unfulfilled":
		return orderv1.OrderStatus_ORDER_STATUS_UNFULFILLED
	case "fulfilled":
		return orderv1.OrderStatus_ORDER_STATUS_FULFILLED
	case "cancelled":
		return orderv1.OrderStatus_ORDER_STATUS_CANCELLED
	case "refunded":
		return orderv1.OrderStatus_ORDER_STATUS_REFUNDED
	default:
		return orderv1.OrderStatus_ORDER_STATUS_UNSPECIFIED
	}
}

func (s *OrderService) dbCustomerToProto(order db.Order) *orderv1.CustomerInfo {
	// Helper function to safely dereference string pointers
	safeString := func(ptr *string) string {
		if ptr == nil {
			return ""
		}
		return *ptr
	}

	return &orderv1.CustomerInfo{
		Email: order.CustomerEmail,
		Name:  order.CustomerName,
		ShippingAddress: &orderv1.Address{
			Line1:      safeString(order.ShippingAddressLine1),
			Line2:      safeString(order.ShippingAddressLine2),
			City:       safeString(order.ShippingAddressCity),
			PostalCode: safeString(order.ShippingAddressPostalCode),
			Country:    safeString(order.ShippingAddressCountry),
		},
	}
}

func (s *OrderService) dbPaymentInfoToProto(order db.Order) *orderv1.PaymentInfo {
	// Return nil if no payment method information is available
	if order.PaymentMethodID == nil || *order.PaymentMethodID == "" {
		return nil
	}

	// Helper function to safely dereference string pointers
	safeString := func(ptr *string) string {
		if ptr == nil {
			return ""
		}
		return *ptr
	}

	// Helper function to safely dereference int32 pointers
	safeInt32 := func(ptr *int32) int32 {
		if ptr == nil {
			return 0
		}
		return *ptr
	}

	paymentInfo := &orderv1.PaymentInfo{
		PaymentMethodId: safeString(order.PaymentMethodID),
		CardBrand:       safeString(order.CardBrand),
		CardLast4:       safeString(order.CardLast4),
		CardExpMonth:    safeInt32(order.CardExpMonth),
		CardExpYear:     safeInt32(order.CardExpYear),
	}

	if order.CardFunding != nil {
		paymentInfo.CardFunding = order.CardFunding
	}

	return paymentInfo
}
