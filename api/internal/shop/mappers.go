package shop

import (
	shopv1 "github.com/loopmart/loopmart/api/gen/shop/v1"
	"github.com/loopmart/loopmart/api/internal/shared/db"
)

func mapCreateShopRowToProto(shop *db.CreateShopRow) *shopv1.Shop {
	protoShop := &shopv1.Shop{
		Id:      shop.ID.String(),
		Slug:    shop.Slug,
		Name:    shop.Name,
		OwnerId: shop.OwnerID,
	}
	
	if shop.Description != nil {
		protoShop.Description = shop.Description
	}
	
	if shop.Logo != nil {
		protoShop.Logo = shop.Logo
	}
	
	if shop.Phone != nil {
		protoShop.Phone = shop.Phone
	}
	
	protoShop.ConnectAccountId = shop.ConnectAccountID
	
	return protoShop
}

func mapGetShopRowToProto(shop *db.GetShopBySlugRow) *shopv1.Shop {
	protoShop := &shopv1.Shop{
		Id:               shop.ID.String(),
		Slug:             shop.Slug,
		Name:             shop.Name,
		OwnerId:          shop.OwnerID,
		ConnectAccountId: shop.ConnectAccountID,
	}
	
	if shop.Description != nil {
		protoShop.Description = shop.Description
	}
	
	if shop.Logo != nil {
		protoShop.Logo = shop.Logo
	}
	
	if shop.Phone != nil {
		protoShop.Phone = shop.Phone
	}
	
	return protoShop
}

func mapListShopRowToProto(shop *db.ListShopsRow) *shopv1.Shop {
	protoShop := &shopv1.Shop{
		Id:               shop.ID.String(),
		Slug:             shop.Slug,
		Name:             shop.Name,
		OwnerId:          shop.OwnerID,
		ConnectAccountId: shop.ConnectAccountID,
	}
	
	if shop.Description != nil {
		protoShop.Description = shop.Description
	}
	
	if shop.Logo != nil {
		protoShop.Logo = shop.Logo
	}
	
	if shop.Phone != nil {
		protoShop.Phone = shop.Phone
	}
	
	return protoShop
}

func mapListShopsByOwnerRowToProto(shop db.ListShopsByOwnerRow) *shopv1.Shop {
	protoShop := &shopv1.Shop{
		Id:               shop.ID.String(),
		Slug:             shop.Slug,
		Name:             shop.Name,
		OwnerId:          shop.OwnerID,
		ConnectAccountId: shop.ConnectAccountID,
	}
	
	if shop.Description != nil {
		protoShop.Description = shop.Description
	}
	
	if shop.Logo != nil {
		protoShop.Logo = shop.Logo
	}
	
	if shop.Phone != nil {
		protoShop.Phone = shop.Phone
	}
	
	return protoShop
}

func mapGetShopByIDRowToProto(shop *db.GetShopByIDRow) *shopv1.Shop {
	protoShop := &shopv1.Shop{
		Id:               shop.ID.String(),
		Slug:             shop.Slug,
		Name:             shop.Name,
		OwnerId:          shop.OwnerID,
		ConnectAccountId: shop.ConnectAccountID,
	}
	
	if shop.Description != nil {
		protoShop.Description = shop.Description
	}
	
	if shop.Logo != nil {
		protoShop.Logo = shop.Logo
	}
	
	if shop.Phone != nil {
		protoShop.Phone = shop.Phone
	}
	
	return protoShop
}