package shop

import (
	"context"

	"github.com/google/uuid"
	"github.com/loopmart/loopmart/api/gen/shop/v1/shopv1connect"
	"github.com/loopmart/loopmart/api/internal/connect_account"
	"github.com/loopmart/loopmart/api/internal/shared/db"
	"github.com/stripe/stripe-go/v82"
)

var _ shopv1connect.ShopServiceHandler = (*ShopService)(nil)

type ShopService struct {
	q                     *db.Queries
	connectAccountService *connectaccount.Service
	stripeClient          *stripe.Client
}

func NewShopService(q *db.Queries, connectAccountService *connectaccount.Service, stripeClient *stripe.Client) *ShopService {
	return &ShopService{
		q:                     q,
		connectAccountService: connectAccountService,
		stripeClient:          stripeClient,
	}
}

func (s *ShopService) GetByID(ctx context.Context, shopID string) (*db.GetShopByIDRow, error) {
	id, err := uuid.Parse(shopID)
	if err != nil {
		return nil, err
	}
	
	shop, err := s.q.GetShopByID(ctx, id)
	if err != nil {
		return nil, err
	}
	
	return &shop, nil
}

func (s *ShopService) GetByIDs(ctx context.Context, shopIDs []string) (map[string]*db.GetShopsByIDsRow, error) {
	if len(shopIDs) == 0 {
		return make(map[string]*db.GetShopsByIDsRow), nil
	}

	// Parse shop IDs to UUIDs
	uuids := make([]uuid.UUID, 0, len(shopIDs))
	for _, shopID := range shopIDs {
		id, err := uuid.Parse(shopID)
		if err != nil {
			return nil, err
		}
		uuids = append(uuids, id)
	}
	
	shops, err := s.q.GetShopsByIDs(ctx, uuids)
	if err != nil {
		return nil, err
	}
	
	// Convert to map for easy lookup
	shopMap := make(map[string]*db.GetShopsByIDsRow, len(shops))
	for i := range shops {
		shopMap[shops[i].ID.String()] = &shops[i]
	}
	
	return shopMap, nil
}