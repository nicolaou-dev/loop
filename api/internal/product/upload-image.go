package product

import (
	"bytes"
	"context"
	"fmt"

	"connectrpc.com/connect"
	"github.com/cloudinary/cloudinary-go/v2/api/uploader"
	"github.com/google/uuid"

	productv1 "github.com/loopmart/loopmart/api/gen/product/v1"
	"github.com/loopmart/loopmart/api/internal/shared/db"
)

func (ps *ProductService) UploadImage(
	ctx context.Context,
	req *connect.Request[productv1.UploadImageRequest],
) (*connect.Response[productv1.UploadImageResponse], error) {

	productID, err := uuid.Parse(req.Msg.ProductId)
	if err != nil {
		return nil, connect.NewError(connect.CodeInvalidArgument, fmt.Errorf("invalid product ID: %w", err))
	}

	product, err := ps.q.GetProduct(ctx, productID)
	if err != nil {
		return nil, connect.NewError(connect.CodeNotFound, fmt.Errorf("product not found: %w", err))
	}

	publicID := fmt.Sprintf("products/%s/%s", product.ShopID, productID.String())

	overwrite := true
	uploadResult, err := ps.cld.Upload.Upload(
		ctx,
		bytes.NewReader(req.Msg.Image),
		uploader.UploadParams{
			PublicID:     publicID,
			ResourceType: "image",
			Folder:       "loopmart/products",
			Overwrite:    &overwrite,
		},
	)
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to upload image: %w", err))
	}

	_, err = ps.q.UpdateProductImage(ctx, db.UpdateProductImageParams{
		ID:       productID,
		ImageUrl: uploadResult.SecureURL,
	})
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to update product image URL: %w", err))
	}

	return connect.NewResponse(&productv1.UploadImageResponse{
		ImageUrl: uploadResult.SecureURL,
	}), nil
}
