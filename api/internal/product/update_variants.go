package product

import (
	"context"

	"connectrpc.com/connect"
	"github.com/google/uuid"
	productv1 "github.com/loopmart/loopmart/api/gen/product/v1"
	"github.com/loopmart/loopmart/api/internal/shared/db"
	"github.com/loopmart/loopmart/api/internal/shared/utils"
)

// updateProductVariants handles the complex logic of updating product variants
func (ps *ProductService) updateProductVariants(
	ctx context.Context,
	qtx *db.Queries,
	productID uuid.UUID,
	newVariants []*productv1.ProductVariantUpdate,
) error {
	// Get existing variants
	existingVariants, err := qtx.GetActiveProductVariants(ctx, productID)
	if err != nil {
		return err
	}

	// Prepare data for bulk operations
	var (
		// For updates
		updateIDs             []uuid.UUID
		updatePrices          []int64
		updateSelectedOptions [][]byte

		// For new inserts
		newVariantsData []db.BulkCreateProductVariantsParams

		// Track which existing variants are being updated
		updatingVariantIDs = make(map[uuid.UUID]bool)
	)

	// Process variants from request
	for _, newVariant := range newVariants {
		// Convert selected options to JSON
		selectedOptionsJSON, err := utils.SelectedOptionsToJSON(newVariant.SelectedOptions)
		if err != nil {
			return err
		}

		if newVariant.Id != nil && *newVariant.Id != "" {
			// Update existing variant
			variantID, err := uuid.Parse(*newVariant.Id)
			if err != nil {
				return connect.NewError(connect.CodeInvalidArgument, err)
			}

			updateIDs = append(updateIDs, variantID)
			updatePrices = append(updatePrices, newVariant.Price)
			updateSelectedOptions = append(updateSelectedOptions, selectedOptionsJSON)
			updatingVariantIDs[variantID] = true
		} else {
			// Create new variant
			isActive := true
			newVariantsData = append(newVariantsData, db.BulkCreateProductVariantsParams{
				ID:              uuid.New(),
				ProductID:       productID,
				Price:           newVariant.Price,
				SelectedOptions: selectedOptionsJSON,
				IsActive:        &isActive,
			})
		}
	}

	// Perform bulk update if there are variants to update
	if len(updateIDs) > 0 {
		err = qtx.BulkUpdateProductVariants(ctx, db.BulkUpdateProductVariantsParams{
			Column1: updateIDs,
			Column2: updatePrices,
			Column3: updateSelectedOptions,
		})
		if err != nil {
			return err
		}
	}

	// Perform bulk insert if there are new variants
	if len(newVariantsData) > 0 {
		_, err = qtx.BulkCreateProductVariants(ctx, newVariantsData)
		if err != nil {
			return err
		}
	}

	// Collect variant IDs that need to be checked for orders
	var variantIDsToCheck []uuid.UUID
	for _, existingVariant := range existingVariants {
		if !updatingVariantIDs[existingVariant.ID] {
			variantIDsToCheck = append(variantIDsToCheck, existingVariant.ID)
		}
	}

	if len(variantIDsToCheck) == 0 {
		return nil // No variants to archive or delete
	}

	// Batch check which variants have orders
	orderChecks, err := qtx.BatchCheckVariantsHaveOrders(ctx, variantIDsToCheck)
	if err != nil {
		return err
	}

	// Separate variants into those to archive and those to delete
	var (
		variantsToArchive []uuid.UUID
		variantsToDelete  []uuid.UUID
	)

	for _, check := range orderChecks {
		if check.HasOrders {
			variantsToArchive = append(variantsToArchive, check.VariantID)
		} else {
			variantsToDelete = append(variantsToDelete, check.VariantID)
		}
	}

	// Bulk archive variants with orders
	if len(variantsToArchive) > 0 {
		err = qtx.BulkArchiveProductVariants(ctx, variantsToArchive)
		if err != nil {
			return err
		}
	}

	// Bulk delete variants without orders
	if len(variantsToDelete) > 0 {
		err = qtx.BulkDeleteProductVariants(ctx, variantsToDelete)
		if err != nil {
			return err
		}
	}

	return nil
}

