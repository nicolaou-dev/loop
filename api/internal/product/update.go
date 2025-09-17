package product

import (
	"context"
	"fmt"

	"connectrpc.com/connect"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	productv1 "github.com/loopmart/loopmart/api/gen/product/v1"
	shopv1 "github.com/loopmart/loopmart/api/gen/shop/v1"
	"github.com/loopmart/loopmart/api/internal/shared/db"
)

func (ps *ProductService) Update(
	ctx context.Context,
	req *connect.Request[productv1.UpdateRequest],
) (*connect.Response[productv1.UpdateResponse], error) {
	// Parse product ID
	productId, err := uuid.Parse(req.Msg.Id)
	if err != nil {
		return nil, connect.NewError(connect.CodeInvalidArgument, err)
	}

	// Get shop slug from header and verify ownership
	shopSlug := req.Header().Get("X-Shop-Slug")
	if shopSlug == "" {
		return nil, connect.NewError(connect.CodeInvalidArgument, fmt.Errorf("shop slug required"))
	}

	// Start transaction
	tx, err := ps.pool.BeginTx(ctx, pgx.TxOptions{})
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to start transaction: %w", err))
	}
	defer tx.Rollback(ctx)

	qtx := ps.q.WithTx(tx)

	// Verify product exists and belongs to shop
	product, err := qtx.GetProduct(ctx, productId)
	if err != nil {
		return nil, connect.NewError(connect.CodeNotFound, fmt.Errorf("product not found: %w", err))
	}

	// Get shop and verify ownership
	shopReq := connect.NewRequest(&shopv1.GetRequest{Slug: shopSlug})
	shopResp, err := ps.shopService.Get(ctx, shopReq)
	if err != nil {
		return nil, connect.NewError(connect.CodeNotFound, fmt.Errorf("shop not found"))
	}
	shop := shopResp.Msg.Shop

	if product.ShopID != shop.Id {
		return nil, connect.NewError(connect.CodePermissionDenied, fmt.Errorf("product does not belong to this shop"))
	}

	// Update basic product info including price
	updateProductParams := db.UpdateProductParams{
		ID:          productId,
		Name:        req.Msg.Name,
		Description: req.Msg.Description,
		Price:       req.Msg.Price,
	}

	_, err = qtx.UpdateProduct(ctx, updateProductParams)
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to update product in database: %w", err))
	}

	// Update variants
	if len(req.Msg.Variants) == 0 && product.HasVariants != nil && *product.HasVariants {
		// Delete all variants efficiently when going from variants to no variants
		err = qtx.DeleteProductVariants(ctx, productId)
		if err != nil {
			return nil, connect.NewError(connect.CodeInternal, err)
		}
	} else if len(req.Msg.Variants) > 0 {
		// Update variants normally
		err = ps.updateProductVariants(ctx, qtx, productId, req.Msg.Variants)
		if err != nil {
			return nil, err
		}
	}

	// Determine if product has variants
	hasVariants := len(req.Msg.Variants) > 0
	if hasVariants != (product.HasVariants != nil && *product.HasVariants) {
		err = qtx.UpdateProductHasVariants(ctx, db.UpdateProductHasVariantsParams{
			ID:          productId,
			HasVariants: &hasVariants,
		})
		if err != nil {
			return nil, connect.NewError(connect.CodeInternal, err)
		}
	}

	// Commit transaction
	if err := tx.Commit(ctx); err != nil {
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to commit transaction: %w", err))
	}

	// Get the updated product
	productResp, err := ps.Get(ctx, connect.NewRequest(&productv1.GetRequest{Id: productId.String()}))
	if err != nil {
		return nil, err
	}

	return connect.NewResponse(&productv1.UpdateResponse{
		Product: productResp.Msg.Product,
	}), nil
}
