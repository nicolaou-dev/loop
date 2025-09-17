package product

import (
	"context"
	"errors"

	"connectrpc.com/connect"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	productv1 "github.com/loopmart/loopmart/api/gen/product/v1"
	shopv1 "github.com/loopmart/loopmart/api/gen/shop/v1"
	"github.com/loopmart/loopmart/api/internal/shared/db"
	"github.com/loopmart/loopmart/api/internal/shared/utils"
)

func (ps *ProductService) Create(
	ctx context.Context,
	req *connect.Request[productv1.CreateRequest],
) (*connect.Response[productv1.CreateResponse], error) {
	// Get shop slug from header and fetch shop details
	shopSlug := req.Header().Get("X-Shop-Slug")
	if shopSlug == "" {
		return nil, connect.NewError(connect.CodeInvalidArgument, errors.New("shop slug required"))
	}

	// Fetch shop details using shop service
	shopReq := connect.NewRequest(&shopv1.GetRequest{
		Slug: shopSlug,
	})
	shopResp, err := ps.shopService.Get(ctx, shopReq)
	if err != nil {
		return nil, connect.NewError(connect.CodeNotFound, errors.New("shop not found"))
	}

	productId := uuid.New()

	// Determine if product has variants
	hasVariants := len(req.Msg.Variants) > 0

	defaultPrice := req.Msg.Price

	// Generate slug from product name
	baseSlug := generateSlug(req.Msg.Name)
	slug, err := ps.ensureUniqueSlug(ctx, shopResp.Msg.Shop.Id, baseSlug, nil)
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, err)
	}

	// Start transaction
	tx, err := ps.pool.BeginTx(ctx, pgx.TxOptions{})
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, err)
	}
	defer tx.Rollback(ctx)

	qtx := ps.q.WithTx(tx)

	// Create product in database
	product, err := qtx.CreateProduct(ctx, db.CreateProductParams{
		ID:          productId,
		ShopID:      shopResp.Msg.Shop.Id,
		Name:        req.Msg.Name,
		Description: req.Msg.Description,
		Price:       defaultPrice,
		HasVariants: &hasVariants,
		Slug:        slug,
	})

	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, err)
	}


	// Create variants or default variant
	var variants []*productv1.ProductVariant
	if hasVariants && len(req.Msg.Variants) > 0 {
		// Create provided variants
		for _, variantReq := range req.Msg.Variants {
			variantId := uuid.New()
			variantPrice := variantReq.Price

			// Convert selected options to JSON
			selectedOptionsJSON, err := utils.SelectedOptionsToJSON(variantReq.SelectedOptions)
			if err != nil {
				return nil, connect.NewError(connect.CodeInternal, err)
			}

			// Create variant in database
			isActive := true
			_, err = qtx.CreateProductVariant(ctx, db.CreateProductVariantParams{
				ID:              variantId,
				ProductID:       productId,
				Price:           variantPrice,
				SelectedOptions: selectedOptionsJSON,
				IsActive:        &isActive,
			})
			if err != nil {
				return nil, connect.NewError(connect.CodeInternal, err)
			}

			variants = append(variants, &productv1.ProductVariant{
				Id:              variantId.String(),
				Price:           variantReq.Price,
				SelectedOptions: variantReq.SelectedOptions,
			})
		}
	} else {
		// Create default variant for products without variants
		variantId := uuid.New()
		isActive := true
		_, err = qtx.CreateProductVariant(ctx, db.CreateProductVariantParams{
			ID:              variantId,
			ProductID:       productId,
			Price:           defaultPrice,
			SelectedOptions: nil, // No options for default variant
			IsActive:        &isActive,
		})
		if err != nil {
			return nil, connect.NewError(connect.CodeInternal, err)
		}

		variants = append(variants, &productv1.ProductVariant{
			Id:       variantId.String(),
			Price:    req.Msg.Price,
		})
	}

	// Commit transaction
	if err := tx.Commit(ctx); err != nil {
		return nil, connect.NewError(connect.CodeInternal, err)
	}

	return connect.NewResponse(&productv1.CreateResponse{
		Product: &productv1.Product{
			Id:          product.ID.String(),
			ShopId:      product.ShopID,
			Name:        product.Name,
			Description: product.Description,
			ImageUrl:    product.ImageUrl,
			Variants:    variants,
			HasVariants: hasVariants,
			Slug:        product.Slug,
		},
	}), nil
}
