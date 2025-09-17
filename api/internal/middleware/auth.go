package middleware

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strings"

	"maps"

	"connectrpc.com/connect"
	userv1 "github.com/loopmart/loopmart/api/gen/user/v1"
)

// Context keys for auth information
type contextKey string

const (
	authContextKey contextKey = "auth_context"
)

// AuthUser represents basic user information from auth service
type AuthUser struct {
	ID               string `json:"id"`
	Email            string `json:"email"`
	Name             string `json:"name"`
	StripeCustomerID string `json:"stripeCustomerId"`
	IsAnonymous      bool   `json:"isAnonymous"`
}

// AuthContext holds authentication and authorization information
type AuthContext struct {
	User *userv1.User `json:"user"`
	// AuthUser contains the basic auth info from auth service (for backward compatibility)
	AuthUser *AuthUser `json:"authUser,omitempty"`
}

// Session represents session information from auth service
type Session struct {
	ID     string `json:"id"`
	UserID string `json:"userId"`
	// Add other session fields as needed
}

// AuthServiceResponse represents the response from auth service get-session endpoint
type AuthServiceResponse struct {
	User    *AuthUser `json:"user"`
	Session *Session  `json:"session"`
}

// GetAuthContext extracts the auth context from request context
func GetAuthContext(ctx context.Context) (*AuthContext, error) {
	authCtx, ok := ctx.Value(authContextKey).(*AuthContext)
	if !ok {
		return nil, errors.New("auth context not found in request context")
	}
	return authCtx, nil
}

// callAuthService calls the auth service get-session endpoint to get auth information
func callAuthService(authServiceURL string, headers http.Header) (*AuthServiceResponse, error) {
	client := &http.Client{}
	req, err := http.NewRequest("GET", authServiceURL+"/api/auth/get-session", nil)
	if err != nil {
		return nil, fmt.Errorf("failed to create request: %w", err)
	}

	for key, values := range headers {
		if strings.HasPrefix(strings.ToLower(key), "x-") ||
			strings.ToLower(key) == "cookie" {
			for _, value := range values {
				req.Header.Add(key, value)
			}
		}
	}

	resp, err := client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("failed to call auth service: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("auth service returned status %d", resp.StatusCode)
	}

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, fmt.Errorf("failed to read response body: %w", err)
	}

	var authResponse AuthServiceResponse
	if err := json.Unmarshal(body, &authResponse); err != nil {
		return nil, fmt.Errorf("failed to parse auth response: %w", err)
	}

	return &authResponse, nil
}

// fetchShopFromService fetches shop details from the shop service
// UserServiceInterface defines the interface for user service
type UserServiceInterface interface {
	GetUser(context.Context, *connect.Request[userv1.GetUserRequest]) (*connect.Response[userv1.GetUserResponse], error)
}

// ConnectAuthMiddleware is a Connect-specific middleware wrapper that fetches full user details
func ConnectAuthMiddleware(authServiceURL string, userService UserServiceInterface) connect.UnaryInterceptorFunc {
	return func(next connect.UnaryFunc) connect.UnaryFunc {
		return func(ctx context.Context, req connect.AnyRequest) (connect.AnyResponse, error) {
			// Convert Connect headers to http.Header for auth service call
			httpHeaders := make(http.Header)
			maps.Copy(httpHeaders, req.Header())

			// Call auth service to get user and session
			authServiceResp, err := callAuthService(authServiceURL, httpHeaders)
			if err != nil {
				// Log error but continue with empty context to allow graceful degradation
				fmt.Printf("Failed to get auth context: %v\n", err)
				authServiceResp = &AuthServiceResponse{
					User:    nil,
					Session: nil,
				}
			}

			// If we have auth user info, fetch full user details from user service
			if authServiceResp.User != nil && authServiceResp.User.ID != "" {
				// Call user service with the user ID to get full user details
				userReq := &userv1.GetUserRequest{
					UserId: &authServiceResp.User.ID,
				}
				userResp, err := userService.GetUser(ctx, connect.NewRequest(userReq))
				if err == nil && userResp.Msg.User != nil {
					// Set context with full user proto
					authCtx := &AuthContext{
						User:     userResp.Msg.User,
						AuthUser: authServiceResp.User,
					}
					ctx = context.WithValue(ctx, authContextKey, authCtx)
				} else {
					// Fall back to basic auth info if user service call fails
					fmt.Printf("Failed to get user details from user service: %v\n", err)
					ctx = SetAuthContextFromAuthUser(ctx, authServiceResp.User)
				}
			} else {
				// No auth user, set empty context
				ctx = SetAuthContextFromAuthUser(ctx, nil)
			}

			return next(ctx, req)
		}
	}
}

// SetAuthContext sets the auth context with a proto User
func SetAuthContext(ctx context.Context, user *userv1.User) context.Context {
	authCtx := &AuthContext{
		User: user,
	}
	return context.WithValue(ctx, authContextKey, authCtx)
}

// SetAuthContextFromAuthUser sets the auth context from basic auth user info
// This creates a minimal User proto with just the ID populated
func SetAuthContextFromAuthUser(ctx context.Context, authUser *AuthUser) context.Context {
	if authUser == nil {
		return ctx
	}
	
	// Create a minimal proto User with available auth info
	user := &userv1.User{
		Id:               authUser.ID,
		Email:            authUser.Email,
		Name:             authUser.Name,
		StripeCustomerId: authUser.StripeCustomerID,
	}
	
	authCtx := &AuthContext{
		User:     user,
		AuthUser: authUser,
	}
	return context.WithValue(ctx, authContextKey, authCtx)
}

