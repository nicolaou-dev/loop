package shop

import (
	"context"
	"strings"

	"connectrpc.com/connect"
	connectaccountv1 "github.com/loopmart/loopmart/api/gen/connect_account/v1"
	shopv1 "github.com/loopmart/loopmart/api/gen/shop/v1"
	"github.com/loopmart/loopmart/api/internal/shared/db"
)

func (s *ShopService) Create(
	ctx context.Context,
	req *connect.Request[shopv1.CreateRequest],
) (*connect.Response[shopv1.CreateResponse], error) {
	// First, create a Stripe Connect account for this shop
	connectAccountReq := connect.NewRequest(&connectaccountv1.CreateConnectAccountRequest{})
	connectAccountResp, err := s.connectAccountService.CreateConnectAccount(ctx, connectAccountReq)
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, err)
	}
	
	// Generate a slug from the shop name
	slug := generateSlug(req.Msg.Name)
	
	// Handle optional phone number
	var phone *string
	if req.Msg.Phone != nil {
		phone = req.Msg.Phone
	}
	
	// Create the shop with the connect account ID
	shop, err := s.q.CreateShop(ctx, db.CreateShopParams{
		Name:             req.Msg.Name,
		Slug:             slug,
		OwnerID:          req.Msg.OwnerId,
		Phone:            phone,
		ConnectAccountID: connectAccountResp.Msg.Account,
	})
	
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, err)
	}
	
	return connect.NewResponse(&shopv1.CreateResponse{
		Shop: mapCreateShopRowToProto(&shop),
	}), nil
}

func generateSlug(name string) string {
	// Simple slug generation - convert to lowercase and replace spaces with hyphens
	slug := strings.ToLower(name)
	slug = strings.ReplaceAll(slug, " ", "-")
	// Remove any characters that aren't alphanumeric or hyphens
	var result strings.Builder
	for _, r := range slug {
		if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') || r == '-' {
			result.WriteRune(r)
		}
	}
	return result.String()
}