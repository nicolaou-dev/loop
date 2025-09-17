package product

import (
	"context"
	"fmt"
	"regexp"
	"strings"
	
	"github.com/loopmart/loopmart/api/internal/shared/db"
)

// generateSlug creates a URL-friendly slug from a product name
func generateSlug(name string) string {
	// Convert to lowercase
	slug := strings.ToLower(name)
	
	// Replace spaces with hyphens
	slug = strings.ReplaceAll(slug, " ", "-")
	
	// Remove non-alphanumeric characters except hyphens
	reg := regexp.MustCompile(`[^a-z0-9-]+`)
	slug = reg.ReplaceAllString(slug, "")
	
	// Replace multiple hyphens with single hyphen
	reg = regexp.MustCompile(`-+`)
	slug = reg.ReplaceAllString(slug, "-")
	
	// Remove leading/trailing hyphens
	slug = strings.Trim(slug, "-")
	
	// Ensure slug is not empty
	if slug == "" {
		slug = "product"
	}
	
	return slug
}

// ensureUniqueSlug checks if slug exists for the shop and appends number if needed
func (ps *ProductService) ensureUniqueSlug(ctx context.Context, shopID string, baseSlug string, excludeProductID *string) (string, error) {
	slug := baseSlug
	counter := 1
	
	for {
		// Check if slug exists
		product, err := ps.q.GetProductBySlug(ctx, db.GetProductBySlugParams{
			ShopID: shopID,
			Slug:   slug,
		})
		if err != nil {
			// No product with this slug, we can use it
			return slug, nil
		}
		
		// If we're updating and the existing product is the same one, that's ok
		if excludeProductID != nil && product.ID.String() == *excludeProductID {
			return slug, nil
		}
		
		// Slug exists, try with number suffix
		counter++
		slug = fmt.Sprintf("%s-%d", baseSlug, counter)
	}
}