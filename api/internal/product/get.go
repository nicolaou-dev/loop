package product

import (
	"context"

	"connectrpc.com/connect"
	"github.com/google/uuid"
	productv1 "github.com/loopmart/loopmart/api/gen/product/v1"
)

func (ps *ProductService) Get(
	ctx context.Context,
	req *connect.Request[productv1.GetRequest],
) (*connect.Response[productv1.GetResponse], error) {

	productId, err := uuid.Parse(req.Msg.Id)
	if err != nil {
		return nil, connect.NewError(connect.CodeInvalidArgument, err)
	}

	product, err := ps.q.GetProduct(ctx, productId)
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, err)
	}

	imageUrl := product.ImageUrl

	// Load variants
	variants, err := ps.loadProductVariantsAndOptions(ctx, productId)
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, err)
	}

	return connect.NewResponse(&productv1.GetResponse{
		Product: &productv1.Product{
			Id:          product.ID.String(),
			ShopId:      product.ShopID,
			Name:        product.Name,
			Description: product.Description,
			ImageUrl:    imageUrl,
			Variants:    variants,
			HasVariants: product.HasVariants != nil && *product.HasVariants,
			Slug:        product.Slug,
		},
	}), nil
}
