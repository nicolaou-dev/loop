package middleware

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"

	"connectrpc.com/connect"
	embeddedFS "github.com/loopmart/loopmart/api"
	shopv1 "github.com/loopmart/loopmart/api/gen/shop/v1"
	shopv1connect "github.com/loopmart/loopmart/api/gen/shop/v1/shopv1connect"
	"github.com/open-policy-agent/opa/v1/rego"
)

// OPAMiddleware provides authorization using Open Policy Agent
type OPAMiddleware struct {
	queries     map[string]*rego.PreparedEvalQuery
	shopService shopv1connect.ShopServiceClient
}

// NewOPAMiddleware creates a new OPA middleware instance
func NewOPAMiddleware(shopService shopv1connect.ShopServiceClient) (*OPAMiddleware, error) {
	policies := []string{
		"address_authz.rego",
		"cart_authz.rego",
		"checkout_authz.rego",
		"connect_account_authz.rego",
		"finance_authz.rego",
		"notification_authz.rego",
		"order_authz.rego",
		"payment_authz.rego",
		"product_authz.rego",
		"shop_authz.rego",
		"user_authz.rego",
	}

	queries := make(map[string]*rego.PreparedEvalQuery)

	for _, policyFile := range policies {
		// Extract service name from filename (e.g., "cart" from "cart_authz.rego")
		serviceName := strings.TrimSuffix(policyFile, "_authz.rego")

		// Read policy content from embedded filesystem
		policyContent, err := embeddedFS.PolicyFiles.ReadFile("policies/" + policyFile)
		if err != nil {
			return nil, fmt.Errorf("failed to read embedded policy %s: %w", policyFile, err)
		}

		// Create rego query for this policy
		query, err := rego.New(
			rego.Query(fmt.Sprintf("data.opa.%s.result", serviceName)),
			rego.Module(policyFile, string(policyContent)),
		).PrepareForEval(context.Background())

		if err != nil {
			return nil, fmt.Errorf("failed to prepare policy %s: %w", policyFile, err)
		}

		queries[serviceName] = &query
	}

	return &OPAMiddleware{queries: queries, shopService: shopService}, nil
}

// ConnectOPAMiddleware returns a Connect interceptor for OPA authorization
func (m *OPAMiddleware) ConnectOPAMiddleware() connect.UnaryInterceptorFunc {
	return func(next connect.UnaryFunc) connect.UnaryFunc {
		return func(ctx context.Context, req connect.AnyRequest) (connect.AnyResponse, error) {
			// Get auth context (allow anonymous)
			authCtx, _ := GetAuthContext(ctx)

			// Extract service name from procedure path
			serviceName := extractServiceName(req.Spec().Procedure)
			if serviceName == "" {
				return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("unable to determine service"))
			}

			// Get the appropriate policy query
			query, exists := m.queries[serviceName]
			if !exists {
				return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("no policy found for service: %s", serviceName))
			}

			// Extract method name from procedure path
			methodName := extractMethodName(req.Spec().Procedure)

			// Get shop information from X-Shop-Slug header or request body shop_id
			var shop *shopv1.Shop
			var userRole Role = RoleCustomer // Default role

			// Try X-Shop-Slug header first
			shopSlug := req.Header().Get("X-Shop-Slug")
			if shopSlug != "" {
				shopReq := connect.NewRequest(&shopv1.GetRequest{
					Slug: shopSlug,
				})
				shopResp, err := m.shopService.Get(ctx, shopReq)
				if err == nil {
					shop = shopResp.Msg.Shop
				}
			} else {
				// Try to extract shop_id from request body
				shopID := extractShopIDFromRequest(req)
				if shopID != "" {
					// Use GetById for shop_id
					shopReq := connect.NewRequest(&shopv1.GetByIdRequest{
						Id: shopID,
					})
					shopResp, err := m.shopService.GetById(ctx, shopReq)
					if err == nil {
						shop = shopResp.Msg.Shop
					}
				}
			}

			// Handle user role for anonymous users
			var authUser *AuthUser
			if authCtx != nil {
				authUser = authCtx.AuthUser
			}
			userRole = GetUserRole(authUser, shop)

			// Recalculate permissions based on updated role
			permissions := GetPermissionsForRole(userRole)

			// Prepare input for OPA evaluation
			var userID string
			if authCtx != nil && authCtx.User != nil {
				userID = authCtx.User.Id
			}

			var shopID string
			if shop != nil {
				shopID = shop.Id
			}

			// Check for service-to-service authentication
			isServiceToService := req.Header().Get("X-Service-Auth") == "internal"
			
			input := map[string]any{
				"method":             req.Spec().Procedure,
				"user_id":            userID,
				"shop_id":            shopID,
				"permissions":        permissions,
				"path":               methodName,
				"role":               string(userRole),
				"authenticated":      authCtx != nil && authCtx.User != nil,
				"service_to_service": isServiceToService,
			}

			// Evaluate policy
			results, err := query.Eval(ctx, rego.EvalInput(input))
			if err != nil {
				return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("policy evaluation failed: %w", err))
			}

			if len(results) == 0 {
				return nil, connect.NewError(connect.CodePermissionDenied, fmt.Errorf("policy evaluation returned no results"))
			}

			// Parse result
			result, ok := results[0].Expressions[0].Value.(map[string]any)
			if !ok {
				return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("invalid policy result format"))
			}

			// Check if access is allowed
			allow, ok := result["allow"].(bool)
			if !ok || !allow {
				status := 403
				if statusCode, exists := result["status"]; exists {
					if s, ok := statusCode.(int); ok {
						status = s
					}
				}

				message := "Access denied"
				if msg, exists := result["message"]; exists {
					if m, ok := msg.(string); ok {
						message = m
					}
				}

				var code connect.Code
				switch status {
				case 401:
					code = connect.CodeUnauthenticated
				case 403:
					code = connect.CodePermissionDenied
				default:
					code = connect.CodePermissionDenied
				}

				return nil, connect.NewError(code, fmt.Errorf("%s", message))
			}

			// Access granted, proceed with request
			return next(ctx, req)
		}
	}
}

// extractServiceName extracts service name from Connect procedure path
// e.g., "/product.v1.ProductService/Create" -> "product"
func extractServiceName(procedure string) string {
	parts := strings.Split(procedure, "/")
	if len(parts) < 2 {
		return ""
	}

	servicePart := parts[1] // e.g., "product.v1.ProductService"
	serviceParts := strings.Split(servicePart, ".")
	if len(serviceParts) < 1 {
		return ""
	}

	return serviceParts[0] // e.g., "product"
}

// extractMethodName extracts method name from Connect procedure path
// e.g., "/product.v1.ProductService/Create" -> "/Create"
func extractMethodName(procedure string) string {
	parts := strings.Split(procedure, "/")
	if len(parts) < 3 {
		return ""
	}

	return "/" + parts[2] // e.g., "/Create"
}

// extractShopIDFromRequest attempts to extract shop_id from the request body
func extractShopIDFromRequest(req connect.AnyRequest) string {
	// Try to read the request body and parse for shop_id field
	if req.Any() == nil {
		return ""
	}

	// Try to marshal the request to JSON and look for shop_id field
	reqBytes, err := json.Marshal(req.Any())
	if err != nil {
		return ""
	}

	// Parse JSON to look for shop_id field
	var reqData map[string]any
	if err := json.Unmarshal(reqBytes, &reqData); err != nil {
		return ""
	}

	// Look specifically for shop_id field
	if value, exists := reqData["shop_id"]; exists {
		if strValue, ok := value.(string); ok && strValue != "" {
			return strValue
		}
	}

	return ""
}
