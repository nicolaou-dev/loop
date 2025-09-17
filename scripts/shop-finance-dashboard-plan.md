# Shop Finance Dashboard Implementation Plan

## Context & Background

### Current System Overview
- **Platform**: Go-based API with connect-go gRPC services, React admin UI (Vike framework)
- **Payments**: Stripe Connect integration for multi-tenant shops
- **Architecture**: Hexagonal (domain, usecase, repository) with `/internal/` services
- **Database**: PostgreSQL with sqlc for type-safe queries
- **Authorization**: OPA (Open Policy Agent) with role-based permissions

### Existing Implementation
- **Connect Account Service**: `/api/internal/connect_account/service.go`
  - Creates Stripe Connect accounts automatically when shops are created
  - Implements `CreateConnectAccount` and `CreateConnectAccountLink` RPCs
  - Uses Stripe API v82 with Cyprus (CY) as default country
- **Shop Creation Flow**: Automatically creates connect accounts, saves `connect_account_id` to shops table
- **Admin UI**: Currently shows static onboarding page at `/@shop-slug/index/+Page.tsx`
- **Authorization**: Shop-scoped access via `X-Shop-Slug` header, OPA policies in `/api/policies/`

### Current State
- Shops are created with Stripe Connect accounts but have no dashboard access
- Static onboarding UI doesn't check account status or requirements
- No finance management tools for merchants
- Orders exist but aren't linked to payment operations (refunds, disputes)

## Problem Statement
Shops currently don't have access to Stripe dashboard and need a comprehensive finance management system within the admin UI. This plan outlines essential features and implementation phases to provide self-service payment operations without platform involvement.

## Essential Features (Lean but Comprehensive)

### 1. Account Status & Onboarding
- Real-time onboarding status check (`charges_enabled`, `payouts_enabled`, `requirements.currently_due`)
- Outstanding requirements banner
- Re-onboarding link for additional info needed

### 2. Financial Overview
- Current balance & available for payout
- Pending payouts schedule
- Fee breakdown (Stripe fees + platform fees)
- Revenue trends (simple chart)

### 3. Payment Management
- Recent transactions list
- Refund processing (full/partial)
- Dispute management and responses
- Failed payment handling

### 4. Payout Management
- Payout history and tracking
- Manual payout triggers (if enabled)
- Bank account management

### 5. Order Integration
- Link payments to orders
- Order-based refunds
- Transaction details per order

### 6. Reporting & Downloads
- Transaction export (CSV/PDF)
- Tax documents access
- Financial statements
- Settlement reports

### 7. Settings & Compliance
- Tax settings management
- Business information updates
- Notification preferences

## Implementation Phases

### Phase 1: Account Status & Core Infrastructure (High Priority)
1. **Add GetAccountStatus RPC to connect_account service**
   - Retrieve charges_enabled, payouts_enabled, requirements from Stripe
   - Return account readiness status
2. **Update connect_account protobuf**
   - Add GetAccountStatus request/response messages
3. **Replace static onboarding page**
   - Create dynamic status-based UI in admin-ui
   - Show different content based on account readiness
4. **Create /finance section routing**
   - Add finance section with tabbed interface in admin-ui
5. **Implement conditional navigation**
   - Progressive disclosure of features based on account status

### Phase 2: Stripe Embedded Components Integration (High Priority)
1. **Setup Stripe embedded components SDK**
   - Add to admin-ui dependencies
   - Configure authentication tokens for embedded components
2. **Implement core embedded components**:
   - **Account Management** (business details editing)
   - **Balances** (current balance, available payouts)
   - **Notification Banner** (requirements alerts)
   - **Documents** (tax docs, statements download)

### Phase 3: Payment & Order Management (Medium Priority)
1. **Payment management components**
   - **Disputes** embedded component for dispute management ([research](disputes-management-research.md))
   - **Payouts** embedded component for payout history
2. **Order-payment integration**
   - Add RefundOrder RPC to order service with Stripe integration
   - Connect existing order system to Stripe payment intents
   - Add refund functionality to order details page in admin-ui

### Phase 4: Reporting & Analytics (Low Priority)
1. **Financial reporting**
   - Implement transaction export functionality (CSV/PDF)
   - Build fee breakdown calculations (Stripe fees + platform fees)
2. **Dashboard overview**
   - Create dashboard with revenue charts using order + Stripe data
   - Add key financial metrics display

## Technical Implementation Details

### Backend Changes Required

#### Connect Account Service Extensions
```go
// Add to connect_account/service.go
func (s *Service) GetAccountStatus(
    ctx context.Context,
    req *connect.Request[connectaccountv1.GetAccountStatusRequest],
) (*connect.Response[connectaccountv1.GetAccountStatusResponse], error) {
    // Retrieve account from Stripe
    // Return charges_enabled, payouts_enabled, requirements
}
```

#### Order Service Extensions
```go
// Add to order/service.go
func (s *Service) RefundOrder(
    ctx context.Context,
    req *connect.Request[orderv1.RefundOrderRequest],
) (*connect.Response[orderv1.RefundOrderResponse], error) {
    // Process refund via Stripe
    // Update order status
}
```

#### Protobuf Updates
- Add GetAccountStatus to connect_account.proto
- Add RefundOrder to order.proto
- Include account status fields in responses

### Frontend Implementation

#### New Admin UI Structure
```
/admin-ui/pages/@shop-slug/
├── finance/
│   ├── +Page.tsx              # Main finance dashboard
│   ├── overview/+Page.tsx     # Financial overview
│   ├── transactions/+Page.tsx # Transaction history
│   ├── payouts/+Page.tsx      # Payout management
│   ├── disputes/+Page.tsx     # Dispute management
│   └── settings/+Page.tsx     # Financial settings
```

#### Key Components
1. **Conditional rendering** based on account status
2. **Stripe embedded components** as React components
3. **Integration with existing order management**
4. **Responsive tabbed interface** for finance features

### Stripe Embedded Components Usage

#### Required Components
- `stripe-account-management` - Business details editing
- `stripe-balances` - Balance and payout information
- `stripe-notification-banner` - Requirements alerts
- `stripe-documents` - Document downloads
- `stripe-disputes` - Dispute management
- `stripe-payouts` - Payout history

#### Authentication
- Server-side generation of client secrets for embedded components
- Proper scope management for component access

## Benefits of This Approach

1. **No Stripe Dashboard Access Needed** - Complete self-service within platform
2. **Lean Implementation** - Uses pre-built Stripe components
3. **Scalable Architecture** - Easy to add more features later
4. **Merchant Independence** - Shops handle their own payment operations
5. **Platform Control** - Maintain branding and user experience consistency

## Success Metrics

- Reduction in support tickets related to payment operations
- Merchant satisfaction with finance management tools
- Time to complete financial tasks (refunds, dispute responses)
- Merchant retention and engagement with payment features

## Timeline Estimate

- **Phase 1**: 1-2 weeks (core infrastructure)
- **Phase 2**: 2-3 weeks (embedded components)
- **Phase 3**: 2-3 weeks (payment management)
- **Phase 4**: 1-2 weeks (reporting)

**Total**: 6-10 weeks for complete implementation

## Next Steps

1. Start with Phase 1.1: Add GetAccountStatus RPC
2. Update protobuf definitions
3. Implement dynamic status-based UI
4. Proceed through phases systematically

---

*This plan provides a complete replacement for Stripe dashboard access while keeping merchants in control of their payment operations.*