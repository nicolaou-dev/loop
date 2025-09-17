package connectaccount

import (
	"context"
	"log"

	"connectrpc.com/connect"
	"github.com/stripe/stripe-go/v82"

	connectaccountv1 "github.com/loopmart/loopmart/api/gen/connect_account/v1"
	"github.com/loopmart/loopmart/api/gen/connect_account/v1/connect_accountv1connect"
)

type Service struct {
	connect_accountv1connect.UnimplementedConnectAccountServiceHandler
	stripeClient *stripe.Client
}

func NewService(stripeClient *stripe.Client) *Service {
	return &Service{
		stripeClient: stripeClient,
	}
}

func (s *Service) CreateConnectAccount(
	ctx context.Context,
	req *connect.Request[connectaccountv1.CreateConnectAccountRequest],
) (*connect.Response[connectaccountv1.CreateConnectAccountResponse], error) {
	acc, err := s.stripeClient.V1Accounts.Create(ctx, &stripe.AccountCreateParams{
		Controller: &stripe.AccountCreateControllerParams{
			StripeDashboard: &stripe.AccountCreateControllerStripeDashboardParams{
				Type: stripe.String("none"),
			},
		},
		Capabilities: &stripe.AccountCreateCapabilitiesParams{
			CardPayments: &stripe.AccountCreateCapabilitiesCardPaymentsParams{
				Requested: stripe.Bool(true),
			},
			Transfers: &stripe.AccountCreateCapabilitiesTransfersParams{
				Requested: stripe.Bool(true),
			},
		},
		Country: stripe.String("CY"),
	})
	if err != nil {
		log.Printf("An error occurred when calling the Stripe API to create an account: %v", err)
		return nil, connect.NewError(connect.CodeInternal, err)
	}

	return connect.NewResponse(&connectaccountv1.CreateConnectAccountResponse{
		Account: acc.ID,
	}), nil
}

func (s *Service) CreateConnectAccountLink(
	ctx context.Context,
	req *connect.Request[connectaccountv1.CreateConnectAccountLinkRequest],
) (*connect.Response[connectaccountv1.CreateConnectAccountLinkResponse], error) {
	accountLink, err := s.stripeClient.V1AccountLinks.Create(ctx, &stripe.AccountLinkCreateParams{
		Account:    stripe.String(req.Msg.Account),
		ReturnURL:  stripe.String(req.Msg.ReturnUrl),
		RefreshURL: stripe.String(req.Msg.RefreshUrl),
		Type:       stripe.String("account_onboarding"),
	})
	if err != nil {
		log.Printf("An error occurred when calling the Stripe API to create an account link: %v", err)
		return nil, connect.NewError(connect.CodeInternal, err)
	}

	return connect.NewResponse(&connectaccountv1.CreateConnectAccountLinkResponse{
		Url: accountLink.URL,
	}), nil
}

func (s *Service) GetAccountStatus(
	ctx context.Context,
	req *connect.Request[connectaccountv1.GetAccountStatusRequest],
) (*connect.Response[connectaccountv1.GetAccountStatusResponse], error) {
	account, err := s.stripeClient.V1Accounts.GetByID(ctx, req.Msg.Account, &stripe.AccountRetrieveParams{})
	if err != nil {
		log.Printf("An error occurred when calling the Stripe API to get account: %v", err)
		return nil, connect.NewError(connect.CodeInternal, err)
	}

	var disabledReason string
	if account.Requirements.DisabledReason != "" {
		disabledReason = string(account.Requirements.DisabledReason)
	}

	return connect.NewResponse(&connectaccountv1.GetAccountStatusResponse{
		ChargesEnabled: account.ChargesEnabled,
		PayoutsEnabled: account.PayoutsEnabled,
		CurrentlyDue:   account.Requirements.CurrentlyDue,
		EventuallyDue:  account.Requirements.EventuallyDue,
		PastDue:        account.Requirements.PastDue,
		DisabledReason: disabledReason,
	}), nil
}

func (s *Service) CreateComponentSession(
	ctx context.Context,
	req *connect.Request[connectaccountv1.CreateComponentSessionRequest],
) (*connect.Response[connectaccountv1.CreateComponentSessionResponse], error) {
	// Create parameters for account session
	params := &stripe.AccountSessionCreateParams{
		Account: stripe.String(req.Msg.Account),
		Components: &stripe.AccountSessionCreateComponentsParams{},
	}

	// Add components based on request
	for _, component := range req.Msg.Components {
		switch component {
		case "account_management":
			params.Components.AccountManagement = &stripe.AccountSessionCreateComponentsAccountManagementParams{
				Enabled: stripe.Bool(true),
			}
		case "balances":
			params.Components.Balances = &stripe.AccountSessionCreateComponentsBalancesParams{
				Enabled: stripe.Bool(true),
			}
		case "notification_banner":
			params.Components.NotificationBanner = &stripe.AccountSessionCreateComponentsNotificationBannerParams{
				Enabled: stripe.Bool(true),
			}
		case "payouts":
			params.Components.Payouts = &stripe.AccountSessionCreateComponentsPayoutsParams{
				Enabled: stripe.Bool(true),
			}
		}
	}

	session, err := s.stripeClient.V1AccountSessions.Create(ctx, params)
	if err != nil {
		log.Printf("An error occurred when calling the Stripe API to create account session: %v", err)
		return nil, connect.NewError(connect.CodeInternal, err)
	}

	return connect.NewResponse(&connectaccountv1.CreateComponentSessionResponse{
		ClientSecret: session.ClientSecret,
	}), nil
}
