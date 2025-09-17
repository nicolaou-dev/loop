package shop

import (
	"context"
	"fmt"

	"connectrpc.com/connect"
	"github.com/stripe/stripe-go/v82"

	shopv1 "github.com/loopmart/loopmart/api/gen/shop/v1"
	"github.com/loopmart/loopmart/api/internal/middleware"
)

func (s *ShopService) ListBalanceTransactions(
	ctx context.Context,
	req *connect.Request[shopv1.ListBalanceTransactionsRequest],
) (*connect.Response[shopv1.ListBalanceTransactionsResponse], error) {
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
	params := &stripe.BalanceTransactionListParams{}
	params.SetStripeAccount(shop.ConnectAccountID)

	if req.Msg.Limit != nil {
		params.Limit = stripe.Int64(int64(*req.Msg.Limit))
	} else {
		params.Limit = stripe.Int64(10) // Default limit
	}

	if req.Msg.StartingAfter != nil {
		params.StartingAfter = stripe.String(*req.Msg.StartingAfter)
	}

	if req.Msg.EndingBefore != nil {
		params.EndingBefore = stripe.String(*req.Msg.EndingBefore)
	}

	// Fetch balance transactions from Stripe
	iter := s.stripeClient.V1BalanceTransactions.List(ctx, params)
	var transactions []*shopv1.BalanceTransaction
	var hasMore bool

	for bt, err := range iter {
		if err != nil {
			return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to fetch balance transactions: %w", err))
		}

		// Convert fee details
		var feeDetails []*shopv1.FeeDetail
		for _, fee := range bt.FeeDetails {
			feeDetails = append(feeDetails, &shopv1.FeeDetail{
				Amount:      fee.Amount,
				Currency:    string(fee.Currency),
				Description: fee.Description,
				Type:        fee.Type,
			})
		}

		// Convert source to string if available
		var source *string
		if bt.Source != nil {
			source = &bt.Source.ID
		}

		transactions = append(transactions, &shopv1.BalanceTransaction{
			Id:          bt.ID,
			Amount:      bt.Amount,
			Currency:    string(bt.Currency),
			Description: bt.Description,
			Fee:         bt.Fee,
			FeeDetails:  feeDetails,
			Net:         bt.Net,
			Status:      string(bt.Status),
			Type:        string(bt.Type),
			Created:     bt.Created,
			AvailableOn: bt.AvailableOn,
			Source:      source,
		})
	}

	// Check if there are more results by comparing with limit
	if req.Msg.Limit != nil {
		hasMore = len(transactions) >= int(*req.Msg.Limit)
	} else {
		hasMore = len(transactions) >= 10 // Default limit
	}

	return connect.NewResponse(&shopv1.ListBalanceTransactionsResponse{
		Transactions: transactions,
		HasMore:      hasMore,
	}), nil
}
