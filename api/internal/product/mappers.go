package product

import (
	"context"

	"github.com/google/uuid"
	productv1 "github.com/loopmart/loopmart/api/gen/product/v1"
	"github.com/loopmart/loopmart/api/internal/shared/db"
	"github.com/loopmart/loopmart/api/internal/shared/utils"
)

func mapProductToProto(product *db.ListProductsRow) *productv1.Product {
	imageUrl := product.ImageUrl

	return &productv1.Product{
		Id:          product.ID.String(),
		ShopId:      product.ShopID,
		Name:        product.Name,
		Description: product.Description,
		ImageUrl:    imageUrl,
		HasVariants: product.HasVariants != nil && *product.HasVariants,
		Slug:        product.Slug,
	}
}

func (ps *ProductService) loadProductVariantsAndOptions(ctx context.Context, productId uuid.UUID) ([]*productv1.ProductVariant, error) {
	// Load variants
	dbVariants, err := ps.q.GetProductVariants(ctx, productId)
	if err != nil {
		return nil, err
	}

	if len(dbVariants) == 0 {
		return nil, nil
	}

	// Build variants response
	variants := make([]*productv1.ProductVariant, len(dbVariants))
	for i, v := range dbVariants {
		// Convert JSON selected options to protobuf
		var selectedOptions []*productv1.SelectedOption
		if v.SelectedOptions != nil {
			selectedOptions, _ = utils.JSONToSelectedOptions(v.SelectedOptions)
		}

		variants[i] = &productv1.ProductVariant{
			Id:              v.ID.String(),
			Price:           v.Price,
			SelectedOptions: selectedOptions,
		}
	}

	return variants, nil
}
