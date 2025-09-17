package cart

import (
	"context"
	"fmt"
	"strconv"
	"time"

	"github.com/google/uuid"
	cartv1 "github.com/loopmart/loopmart/api/gen/cart/v1"
	"github.com/loopmart/loopmart/api/gen/cart/v1/cartv1connect"
	"github.com/loopmart/loopmart/api/internal/product"
	"github.com/loopmart/loopmart/api/internal/shared/utils"
	"github.com/loopmart/loopmart/api/internal/shop"
	"github.com/redis/go-redis/v9"
	"google.golang.org/protobuf/types/known/timestamppb"
)

var _ cartv1connect.CartServiceHandler = (*CartService)(nil)

type CartService struct {
	rdb *redis.Client
	ps  *product.ProductService
	ss  *shop.ShopService
}

// loadCart loads a cart from Redis hashes and enriches with product data
func (c *CartService) loadCart(ctx context.Context, shopID, cartID string) (*cartv1.Cart, error) {
	hashKey := cartHashKey(shopID, cartID)
	metaKey := cartMetaKey(shopID, cartID)

	// Load metadata
	meta, err := c.rdb.HGetAll(ctx, metaKey).Result()
	if err != nil {
		return nil, fmt.Errorf("failed to load cart metadata: %w", err)
	}
	if len(meta) == 0 {
		return nil, fmt.Errorf("cart not found")
	}

	// Load items
	items, err := c.rdb.HGetAll(ctx, hashKey).Result()
	if err != nil {
		return nil, fmt.Errorf("failed to load cart items: %w", err)
	}

	// Get shop info
	shop, err := c.ss.GetByID(ctx, shopID)
	if err != nil {
		return nil, fmt.Errorf("failed to load shop: %w", err)
	}

	// Build cart response
	cart := &cartv1.Cart{
		Id:       cartID,
		ShopId:   shopID,
		ShopSlug: shop.Slug,
		ShopName: shop.Name,
		Items:    make([]*cartv1.CartItem, 0, len(items)),
	}

	// Parse metadata
	if v, ok := meta["version"]; ok {
		cart.Version, _ = strconv.ParseInt(v, 10, 64)
	}
	if v, ok := meta["created_at"]; ok {
		ts, _ := strconv.ParseInt(v, 10, 64)
		cart.CreatedAt = timestamppb.New(time.Unix(ts, 0))
	}
	if v, ok := meta["updated_at"]; ok {
		ts, _ := strconv.ParseInt(v, 10, 64)
		cart.UpdatedAt = timestamppb.New(time.Unix(ts, 0))
	}

	// Collect variant IDs and quantities
	variantIDs := make([]uuid.UUID, 0, len(items))
	quantities := make(map[string]int)
	for variantID, qtyStr := range items {
		qty, err := strconv.Atoi(qtyStr)
		if err != nil || qty <= 0 {
			continue
		}
		variantUUID, err := uuid.Parse(variantID)
		if err != nil {
			continue
		}
		variantIDs = append(variantIDs, variantUUID)
		quantities[variantID] = qty
	}

	// Batch fetch all variants with products in a single query
	variantsWithProducts, err := c.ps.BatchGetVariantsWithProducts(ctx, variantIDs)
	if err != nil {
		return nil, fmt.Errorf("failed to load variants: %w", err)
	}

	// Build cart items
	subtotal := int64(0)
	totalItems := int32(0)

	for _, vp := range variantsWithProducts {
		variantID := vp.VariantID.String()
		qty, ok := quantities[variantID]
		if !ok {
			continue
		}

		unitPriceCents := vp.VariantPrice
		totalPriceCents := unitPriceCents * int64(qty)

		// Parse selected options from JSON
		var selectedOptions []*cartv1.SelectedOption
		if vp.VariantSelectedOptions != nil {
			protoOptions, err := utils.JSONToSelectedOptions(vp.VariantSelectedOptions)
			if err == nil {
				// Convert to cart proto format
				selectedOptions = make([]*cartv1.SelectedOption, len(protoOptions))
				for i, opt := range protoOptions {
					selectedOptions[i] = &cartv1.SelectedOption{
						Name:  opt.Name,
						Value: opt.Value,
					}
				}
			}
		}

		cartItem := &cartv1.CartItem{
			ProductId:        vp.ProductID.String(),
			VariantId:        variantID,
			ProductName:      vp.ProductName,
			SelectedOptions:  selectedOptions,
			Quantity:         int32(qty),
			UnitPrice:        unitPriceCents,
			TotalPrice:       totalPriceCents,
			ImageUrl:         vp.ImageUrl,
			ProductSlug:      vp.Slug,
		}

		cart.Items = append(cart.Items, cartItem)
		subtotal += totalPriceCents
		totalItems += int32(qty)
	}

	cart.Subtotal = subtotal
	cart.TotalItems = totalItems

	return cart, nil
}

func NewCartService(rdb *redis.Client, ps *product.ProductService, ss *shop.ShopService) *CartService {
	return &CartService{rdb: rdb, ps: ps, ss: ss}
}
