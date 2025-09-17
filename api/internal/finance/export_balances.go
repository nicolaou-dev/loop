package finance

import (
	"context"
	"encoding/csv"
	"fmt"
	"strings"
	"time"

	"connectrpc.com/connect"
	financev1 "github.com/loopmart/loopmart/api/gen/finance/v1"
	"github.com/loopmart/loopmart/api/internal/shop"
	"github.com/stripe/stripe-go/v82"
	"google.golang.org/protobuf/types/known/timestamppb"
)

type FinanceService struct {
	stripeClient *stripe.Client
	shopService  *shop.ShopService
}

func NewFinanceService(stripeClient *stripe.Client, shopService *shop.ShopService) *FinanceService {
	return &FinanceService{
		stripeClient: stripeClient,
		shopService:  shopService,
	}
}

func (s *FinanceService) ExportBalances(
	ctx context.Context,
	req *connect.Request[financev1.ExportBalancesRequest],
) (*connect.Response[financev1.ExportBalancesResponse], error) {
	// Load Cyprus timezone
	loc, err := time.LoadLocation("Europe/Nicosia")
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to load timezone: %w", err))
	}

	// Get shop details to retrieve the connected account ID
	shopDetails, err := s.shopService.GetByID(ctx, req.Msg.ShopId)
	if err != nil {
		return nil, connect.NewError(connect.CodeNotFound, fmt.Errorf("shop not found: %w", err))
	}

	// Use the connected account ID from the shop
	accountID := shopDetails.ConnectAccountID

	// Build query parameters
	params := &stripe.BalanceTransactionListParams{}
	params.SetStripeAccount(accountID)

	// Add date range filters if provided
	// Convert Cyprus timezone dates to UTC timestamps for Stripe API
	if req.Msg.StartDate != nil {
		// Convert to start of day in Cyprus timezone, then to UTC
		startTime := req.Msg.StartDate.AsTime().In(loc)
		startOfDay := time.Date(startTime.Year(), startTime.Month(), startTime.Day(), 0, 0, 0, 0, loc)
		params.Filters.AddFilter("created", "gte", fmt.Sprintf("%d", startOfDay.Unix()))
	}
	
	if req.Msg.EndDate != nil {
		// Convert to end of day in Cyprus timezone, then to UTC
		endTime := req.Msg.EndDate.AsTime().In(loc)
		endOfDay := time.Date(endTime.Year(), endTime.Month(), endTime.Day(), 23, 59, 59, 999999999, loc)
		params.Filters.AddFilter("created", "lte", fmt.Sprintf("%d", endOfDay.Unix()))
	}

	// Fetch balance transactions (already filtered by date at API level)
	var transactions []*stripe.BalanceTransaction
	iter := s.stripeClient.V1BalanceTransactions.List(ctx, params)
	for bt, err := range iter {
		if err != nil {
			return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to fetch balance transactions: %w", err))
		}
		transactions = append(transactions, bt)
	}

	// Generate export based on format
	switch req.Msg.Format {
	case financev1.ExportFormat_EXPORT_FORMAT_CSV:
		return s.exportCSV(transactions, req.Msg.StartDate, req.Msg.EndDate, loc)
	default:
		return nil, connect.NewError(connect.CodeInvalidArgument, fmt.Errorf("unsupported export format"))
	}
}

func (s *FinanceService) exportCSV(transactions []*stripe.BalanceTransaction, startDate, endDate *timestamppb.Timestamp, loc *time.Location) (*connect.Response[financev1.ExportBalancesResponse], error) {
	var buf strings.Builder
	writer := csv.NewWriter(&buf)

	// Write header
	header := []string{
		"ID",
		"Type",
		"Source",
		"Amount",
		"Fee",
		"Net",
		"Currency",
		"Created",
		"Available On",
	}
	if err := writer.Write(header); err != nil {
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to write CSV header: %w", err))
	}

	// Write data rows
	for _, tx := range transactions {
		// Convert source to string if available
		sourceID := ""
		if tx.Source != nil {
			sourceID = tx.Source.ID
		}
		
		row := []string{
			tx.ID,
			string(tx.Type),
			sourceID,
			fmt.Sprintf("%.2f", float64(tx.Amount)/100.0),
			fmt.Sprintf("%.2f", float64(tx.Fee)/100.0),
			fmt.Sprintf("%.2f", float64(tx.Net)/100.0),
			string(tx.Currency),
			time.Unix(tx.Created, 0).In(loc).Format("2006-01-02 15:04:05"),
			time.Unix(tx.AvailableOn, 0).In(loc).Format("2006-01-02 15:04:05"),
		}
		if err := writer.Write(row); err != nil {
			return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to write CSV row: %w", err))
		}
	}

	writer.Flush()
	if err := writer.Error(); err != nil {
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to flush CSV writer: %w", err))
	}

	// Generate filename with date range in Cyprus timezone
	var filename string
	if startDate != nil && endDate != nil {
		filename = fmt.Sprintf("balance_transactions_%s_to_%s.csv", 
			startDate.AsTime().In(loc).Format("2006-01-02"), 
			endDate.AsTime().In(loc).Format("2006-01-02"))
	} else if startDate != nil {
		filename = fmt.Sprintf("balance_transactions_from_%s.csv", 
			startDate.AsTime().In(loc).Format("2006-01-02"))
	} else if endDate != nil {
		filename = fmt.Sprintf("balance_transactions_until_%s.csv", 
			endDate.AsTime().In(loc).Format("2006-01-02"))
	} else {
		filename = fmt.Sprintf("balance_transactions_all_%s.csv", 
			time.Now().In(loc).Format("2006-01-02"))
	}

	return connect.NewResponse(&financev1.ExportBalancesResponse{
		Data:        []byte(buf.String()),
		Filename:    filename,
		ContentType: "text/csv",
	}), nil
}

