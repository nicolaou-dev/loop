# Disputes Management Research

## Shopify Disputes Management Interface

**Location**: Integrated within the Orders section of Shopify Admin
**Navigation**: Shopify Admin → Orders → Filter by "Chargeback and inquiry status"

**Key Interface Elements**:
- **Order-based approach**: Disputes are accessed through individual order pages
- **Status filters**: Open, Submitted, Won, Lost
- **Evidence upload**: Direct file upload for supporting documents
- **Response deadline tracking**: Clear deadlines for dispute responses
- **8 dispute categories**: Fraudulent, unrecognized, subscription canceled, product not received, product unacceptable, duplicate, credit not processed, general

## Stripe Connect Disputes Management

**Components Available**:
1. **Disputes List**: Overview of all disputes for the account
2. **Disputes for Payment**: Individual dispute management per payment

**Features**:
- Embedded within platform's custom interface
- Evidence submission and management
- Accept/contest dispute options
- Multiple disputes per payment handling
- Webhook integration for notifications

## Implementation Recommendation

Based on this research, implement disputes management as a dedicated section within the finance dashboard:

1. **Location**: `/finance/disputes` page in the admin-ui
2. **Use Stripe's Disputes List component** for comprehensive dispute management
3. **Integration with existing orders**: Link disputes back to order details where applicable
4. **Status-based filtering**: Similar to Shopify's approach with clear status categories

### Stripe Connect Implementation

**Disputes List Component**:
```javascript
const disputesList = stripeConnectInstance.create('disputes-list');
container.appendChild(disputesList);
```

**React Implementation**:
```jsx
<ConnectComponentsProvider connectInstance={stripeConnectInstance}>
  <ConnectDisputesList />
</ConnectComponentsProvider>
```

**Required Account Session Features**:
- `disputes_list`
- `dispute_management`
- `refund_management`
- Optional: `destination_on_behalf_of_charge_management`