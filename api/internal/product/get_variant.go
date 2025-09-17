package product

import (
	"context"
	"database/sql"
	"errors"

	"connectrpc.com/connect"
	"github.com/google/uuid"
	productv1 "github.com/loopmart/loopmart/api/gen/product/v1"
	"github.com/loopmart/loopmart/api/internal/shared/utils"
)

func (ps *ProductService) GetVariant(
	ctx context.Context,
	req *connect.Request[productv1.GetVariantRequest],
) (*connect.Response[productv1.GetVariantResponse], error) {
	variantID, err := uuid.Parse(req.Msg.Id)
	if err != nil {
		return nil, connect.NewError(connect.CodeInvalidArgument, err)
	}

	// Get variant with product info
	row, err := ps.q.GetVariantWithProduct(ctx, variantID)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, connect.NewError(connect.CodeNotFound, errors.New("variant not found"))
		}
		return nil, connect.NewError(connect.CodeInternal, err)
	}

	// Parse selected options
	var selectedOptions []*productv1.SelectedOption
	if row.VariantSelectedOptions != nil {
		protoOptions, err := utils.JSONToSelectedOptions(row.VariantSelectedOptions)
		if err == nil {
			selectedOptions = make([]*productv1.SelectedOption, len(protoOptions))
			for i, opt := range protoOptions {
				selectedOptions[i] = &productv1.SelectedOption{
					Name:  opt.Name,
					Value: opt.Value,
				}
			}
		}
	}

	// Build variant response
	variant := &productv1.ProductVariant{
		Id: row.VariantID.String(),
		Price: row.VariantPrice,
		SelectedOptions: selectedOptions,
	}

	// Build product response
	product := &productv1.Product{
		Id:          row.ProductID.String(),
		ShopId:      row.ShopID,
		Name:        row.ProductName,
		Description: row.ProductDescription,
		ImageUrl:    row.ImageUrl,
		HasVariants: row.HasVariants != nil && *row.HasVariants,
		Slug:        row.Slug,
	}

	// Load all variants for the product
	variants, err := ps.loadProductVariantsAndOptions(ctx, row.ProductID)
	if err == nil && len(variants) > 0 {
		product.Variants = variants
	}

	return connect.NewResponse(&productv1.GetVariantResponse{
		Variant: variant,
		Product: product,
	}), nil
}