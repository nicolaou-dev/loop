package product

import (
	"context"
	"database/sql"
	"errors"

	"connectrpc.com/connect"
	productv1 "github.com/loopmart/loopmart/api/gen/product/v1"
	"github.com/loopmart/loopmart/api/internal/shared/db"
)

func (ps *ProductService) GetBySlug(
	ctx context.Context,
	req *connect.Request[productv1.GetBySlugRequest],
) (*connect.Response[productv1.GetBySlugResponse], error) {
	// Get product by shop ID and slug
	product, err := ps.q.GetProductBySlug(ctx, db.GetProductBySlugParams{
		ShopID: req.Msg.ShopId,
		Slug:   req.Msg.Slug,
	})
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, connect.NewError(connect.CodeNotFound, errors.New("product not found"))
		}
		return nil, connect.NewError(connect.CodeInternal, err)
	}

	// Load variants for the product
	variants, err := ps.loadProductVariantsAndOptions(ctx, product.ID)
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, err)
	}

	// Build response
	return connect.NewResponse(&productv1.GetBySlugResponse{
		Product: &productv1.Product{
			Id:          product.ID.String(),
			ShopId:      product.ShopID,
			Name:        product.Name,
			Description: product.Description,
			ImageUrl:    product.ImageUrl,
			Variants:    variants,
			HasVariants: product.HasVariants != nil && *product.HasVariants,
			Slug:        product.Slug,
		},
	}), nil
}