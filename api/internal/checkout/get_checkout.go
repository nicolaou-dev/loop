package checkout

import (
	"context"
	"fmt"

	"connectrpc.com/connect"
	"github.com/google/uuid"
	addressv1 "github.com/loopmart/loopmart/api/gen/address/v1"
	checkoutv1 "github.com/loopmart/loopmart/api/gen/checkout/v1"
	shopv1 "github.com/loopmart/loopmart/api/gen/shop/v1"
	userv1 "github.com/loopmart/loopmart/api/gen/user/v1"
	"github.com/loopmart/loopmart/api/internal/middleware"
	"github.com/loopmart/loopmart/api/internal/shared/utils"
)

func (cs *CheckoutService) GetCheckout(
	ctx context.Context,
	req *connect.Request[checkoutv1.GetCheckoutRequest],
) (*connect.Response[checkoutv1.GetCheckoutResponse], error) {
	authCtx, err := middleware.GetAuthContext(ctx)

	checkoutUUID, err := uuid.Parse(req.Msg.CheckoutId)
	if err != nil {
		return nil, connect.NewError(connect.CodeInvalidArgument, fmt.Errorf("invalid checkout ID: %w", err))
	}

	// Get checkout session
	checkoutSession, err := cs.queries.GetCheckoutSessionByID(ctx, checkoutUUID)
	if err != nil {
		return nil, connect.NewError(connect.CodeNotFound, fmt.Errorf("checkout session not found: %w", err))
	}

	if checkoutSession.UserID != nil && *checkoutSession.UserID != authCtx.User.Id {
		return nil, connect.NewError(connect.CodePermissionDenied, fmt.Errorf("checkout session does not belong to user"))
	}

	// Build shipping address
	var shippingAddress *addressv1.Address
	if checkoutSession.ShippingAddressLine1 != nil {
		shippingAddress = &addressv1.Address{
			Name:       getStringValue(checkoutSession.Name),
			Line1:      getStringValue(checkoutSession.ShippingAddressLine1),
			Line2:      getStringValue(checkoutSession.ShippingAddressLine2),
			City:       getStringValue(checkoutSession.ShippingAddressCity),
			PostalCode: getStringValue(checkoutSession.ShippingAddressPostalCode),
			Country:    getStringValue(checkoutSession.ShippingAddressCountry),
			Phone:      getStringValue(checkoutSession.Phone),
		}
	}

	// Get checkout items
	checkoutItems, err := cs.queries.GetCheckoutSessionItems(ctx, checkoutSession.ID)
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to get checkout items: %w", err))
	}

	// Get shop details
	shop, err := cs.shopService.GetByID(ctx, checkoutSession.ShopID)
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to get shop: %w", err))
	}

	// Build checkout items for response using denormalized data
	var responseItems []*checkoutv1.CheckoutItem
	for _, item := range checkoutItems {
		// Convert JSON selected options to proto format
		var selectedOptions []*checkoutv1.SelectedOption
		if item.SelectedOptions != nil {
			protoOptions, err := utils.JSONToSelectedOptions(item.SelectedOptions)
			if err == nil {
				selectedOptions = make([]*checkoutv1.SelectedOption, len(protoOptions))
				for j, opt := range protoOptions {
					selectedOptions[j] = &checkoutv1.SelectedOption{
						Name:  opt.Name,
						Value: opt.Value,
					}
				}
			}
		}
		
		responseItems = append(responseItems, &checkoutv1.CheckoutItem{
			VariantId:       item.VariantID.String(),
			ProductName:     item.Name,
			SelectedOptions: selectedOptions,
			Quantity:        item.Quantity,
			UnitPrice:       item.Price,
			TotalPrice:      item.TotalPrice,
			ImageUrl:        getStringValue(item.ImageUrl),
		})
	}

	// Get user_id if present
	var userID string
	if checkoutSession.UserID != nil {
		userID = *checkoutSession.UserID
	}

	return connect.NewResponse(&checkoutv1.GetCheckoutResponse{
		CheckoutId: checkoutSession.ID.String(),
		Shop: &shopv1.Shop{
			Id:               checkoutSession.ShopID,
			Slug:             shop.Slug,
			Name:             shop.Name,
			OwnerId:          shop.OwnerID,
			Description:      shop.Description,
			Logo:             shop.Logo,
			Phone:            shop.Phone,
			ConnectAccountId: getStringValue(checkoutSession.ConnectedAccountID),
		},
		Subtotal:                checkoutSession.Subtotal,
		Total:                   checkoutSession.Total,
		Status:                  checkoutSession.Status,
		ShippingAddress:         shippingAddress,
		SetupIntentClientSecret: getStringValue(checkoutSession.SetupIntentID),
		Items:                   responseItems,
		Customer: &userv1.Customer{
			Email: getStringValue(checkoutSession.Email),
			Name:  getStringValue(checkoutSession.Name),
			Phone: getStringValue(checkoutSession.Phone),
		},
		UserId: userID,
	}), nil
}
