package shop

import (
	"context"
	"fmt"

	"connectrpc.com/connect"
	"github.com/stripe/stripe-go/v82"

	shopv1 "github.com/loopmart/loopmart/api/gen/shop/v1"
	"github.com/loopmart/loopmart/api/internal/middleware"
)

func (s *ShopService) GetBalance(
	ctx context.Context,
	req *connect.Request[shopv1.GetBalanceRequest],
) (*connect.Response[shopv1.GetBalanceResponse], error) {
	// Get auth context
	authCtx, err := middleware.GetAuthContext(ctx)
	if err != nil {
		return nil, connect.NewError(connect.CodeUnauthenticated, fmt.Errorf("authentication required"))
	}

	// Get shop to verify ownership and get connect account ID
	shop, err := s.GetByID(ctx, req.Msg.ShopId)
	if err != nil {
		return nil, connect.NewError(connect.CodeNotFound, fmt.Errorf("shop not found: %w", err))
	}

	// Check if user owns the shop
	if shop.OwnerID != authCtx.User.Id {
		return nil, connect.NewError(connect.CodePermissionDenied, fmt.Errorf("access denied"))
	}

	// Set up Stripe parameters
	params := &stripe.BalanceRetrieveParams{}
	params.SetStripeAccount(shop.ConnectAccountID)

	// Fetch balance from Stripe
	balance, err := s.stripeClient.V1Balance.Retrieve(ctx, params)
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to fetch balance: %w", err))
	}

	// Convert Stripe balance to protobuf format
	var balances []*shopv1.Balance
	for _, stripeBalance := range balance.Available {
		balances = append(balances, &shopv1.Balance{
			Currency:  string(stripeBalance.Currency),
			Available: stripeBalance.Amount,
			Pending:   0, // Will be updated below
		})
	}

	// Add pending amounts
	for _, stripePending := range balance.Pending {
		found := false
		for _, b := range balances {
			if b.Currency == string(stripePending.Currency) {
				b.Pending = stripePending.Amount
				found = true
				break
			}
		}
		if !found {
			balances = append(balances, &shopv1.Balance{
				Currency:  string(stripePending.Currency),
				Available: 0,
				Pending:   stripePending.Amount,
			})
		}
	}

	return connect.NewResponse(&shopv1.GetBalanceResponse{
		Balances: balances,
	}), nil
}