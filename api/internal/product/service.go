package product

import (
	"context"
	
	"github.com/cloudinary/cloudinary-go/v2"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/loopmart/loopmart/api/gen/product/v1/productv1connect"
	"github.com/loopmart/loopmart/api/internal/shared/db"
	"github.com/loopmart/loopmart/api/internal/shop"
	"github.com/stripe/stripe-go/v82"
)

var _ productv1connect.ProductServiceHandler = (*ProductService)(nil)

type ProductService struct {
	q           *db.Queries
	pool        *pgxpool.Pool
	sc          *stripe.Client
	cld         *cloudinary.Cloudinary
	shopService *shop.ShopService
}

func NewProductService(
	pool *pgxpool.Pool,
	q *db.Queries,
	sc *stripe.Client,
	cld *cloudinary.Cloudinary,
	shopService *shop.ShopService,
) *ProductService {
	return &ProductService{
		q:           q,
		pool:        pool,
		sc:          sc,
		cld:         cld,
		shopService: shopService,
	}
}

// BatchGetVariantsWithProducts retrieves multiple variants with their product information in a single query
func (ps *ProductService) BatchGetVariantsWithProducts(ctx context.Context, variantIDs []uuid.UUID) ([]db.BatchGetVariantsWithProductsRow, error) {
	return ps.q.BatchGetVariantsWithProducts(ctx, variantIDs)
}
