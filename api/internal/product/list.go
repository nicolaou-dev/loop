package product

import (
	"context"

	"connectrpc.com/connect"
	productv1 "github.com/loopmart/loopmart/api/gen/product/v1"
	"github.com/loopmart/loopmart/api/internal/shared/db"
	"github.com/loopmart/loopmart/api/internal/shared/utils"
)

func (ps *ProductService) List(
	ctx context.Context,
	req *connect.Request[productv1.ListRequest],
) (*connect.Response[productv1.ListResponse], error) {
	var offset int32
	if req.Msg.PageToken != "" {
		offsetInt, err := utils.DecodePageToken(req.Msg.PageToken)
		if err != nil {
			return nil, connect.NewError(connect.CodeInvalidArgument, err)
		}
		offset = int32(offsetInt)
	}

	productList, err := ps.q.ListProducts(ctx,
		db.ListProductsParams{
			ShopID: req.Msg.ShopId,
			Limit:  req.Msg.PageSize,
			Offset: offset,
		},
	)

	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, err)
	}

	nextPageToken := ""
	// Only generate a next page token if we received a full page of results,
	// which indicates there might be more results
	if len(productList) == int(req.Msg.PageSize) {
		nextPageToken = utils.EncodePageToken(int(offset + req.Msg.PageSize))

	}

	products := make([]*productv1.Product, 0, len(productList))
	for _, p := range productList {
		product := mapProductToProto(&p)
		
		// Load variants for each product (all products have at least a default variant)
		variants, err := ps.loadProductVariantsAndOptions(ctx, p.ID)
		if err == nil && len(variants) > 0 {
			product.Variants = variants
		}
		
		products = append(products, product)
	}

	return connect.NewResponse(&productv1.ListResponse{
		Products:      products,
		NextPageToken: nextPageToken,
	}), nil
}
