package product

import (
	"context"

	"connectrpc.com/connect"
	"github.com/google/uuid"
	productv1 "github.com/loopmart/loopmart/api/gen/product/v1"
)

func (ps *ProductService) BatchGet(
	ctx context.Context,
	req *connect.Request[productv1.BatchGetRequest],
) (*connect.Response[productv1.BatchGetResponse], error) {
	productIDs := make([]uuid.UUID, len(req.Msg.Ids))
	for i, id := range req.Msg.Ids {
		productID, err := uuid.Parse(id)
		if err != nil {
			return nil, connect.NewError(connect.CodeInvalidArgument, err)
		}
		productIDs[i] = productID
	}

	products, err := ps.q.GetProductsByIDs(ctx, productIDs)
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, err)
	}

	pbProducts := make([]*productv1.Product, len(products))
	for i, p := range products {
		// Load variants for each product
		variants, _ := ps.loadProductVariantsAndOptions(ctx, p.ID)
		
		pbProducts[i] = &productv1.Product{
			Id:          p.ID.String(),
			ShopId:      p.ShopID,
			Name:        p.Name,
			Description: p.Description,
			ImageUrl:    p.ImageUrl,
			Variants:    variants,
			HasVariants: p.HasVariants != nil && *p.HasVariants,
		}
	}

	return connect.NewResponse(&productv1.BatchGetResponse{
		Products: pbProducts,
	}), nil
}
