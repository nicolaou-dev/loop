package cart

import (
	cartv1 "github.com/loopmart/loopmart/api/gen/cart/v1"
	"github.com/loopmart/loopmart/api/internal/shared/db"
	"google.golang.org/protobuf/types/known/timestamppb"
)

// emptyCart returns an empty cart proto with shop information
func emptyCart(shop *db.GetShopByIDRow) *cartv1.Cart {
	return &cartv1.Cart{
		Id:         "",
		ShopId:     shop.ID.String(),
		ShopSlug:   shop.Slug,
		ShopName:   shop.Name,
		Items:      []*cartv1.CartItem{},
		Subtotal:   0,
		TotalItems: 0,
		Version:    0,
		CreatedAt:  timestamppb.Now(),
		UpdatedAt:  timestamppb.Now(),
	}
}

// emptyCartResponse wraps an empty cart in the appropriate response type
func emptyCartResponse(shop *db.GetShopByIDRow) *cartv1.GetCartResponse {
	return &cartv1.GetCartResponse{
		Cart: emptyCart(shop),
	}
}

// emptySetLineItemResponse wraps an empty cart for SetLineItem responses
func emptySetLineItemResponse(shop *db.GetShopByIDRow) *cartv1.SetLineItemResponse {
	return &cartv1.SetLineItemResponse{
		Cart: emptyCart(shop),
	}
}