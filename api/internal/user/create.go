package user

import (
	"context"
	"fmt"

	"connectrpc.com/connect"
	"github.com/google/uuid"
	userv1 "github.com/loopmart/loopmart/api/gen/user/v1"
	"github.com/loopmart/loopmart/api/internal/shared/db"
	"github.com/stripe/stripe-go/v82"
)

func (s *UserService) CreateUser(
	ctx context.Context,
	req *connect.Request[userv1.CreateUserRequest],
) (*connect.Response[userv1.CreateUserResponse], error) {
	// Try to get existing user first
	existingUser, err := s.queries.GetUserByEmail(ctx, req.Msg.Email)
	if err == nil {
		// User already exists, return it
		return connect.NewResponse(&userv1.CreateUserResponse{
			User: dbUserToProto(existingUser),
		}), nil
	}

	// User doesn't exist, create new one
	userID := uuid.New().String()
	var name *string
	if req.Msg.Name != "" {
		name = &req.Msg.Name
	}

	// Create Stripe customer
	customerParams := &stripe.CustomerCreateParams{
		Email: stripe.String(req.Msg.Email),
		Name:  stripe.String(""), // Empty name as requested
	}
	
	customer, err := s.stripeClient.V1Customers.Create(ctx, customerParams)
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to create Stripe customer: %w", err))
	}

	user, err := s.queries.CreateUser(ctx, db.CreateUserParams{
		ID:               userID,
		Email:            req.Msg.Email,
		EmailVerified:    false,
		Name:             name,
		StripeCustomerId: customer.ID,
	})
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to create user: %w", err))
	}

	return connect.NewResponse(&userv1.CreateUserResponse{
		User: dbUserToProto(user),
	}), nil
}

func dbUserToProto(user db.User) *userv1.User {
	protoUser := &userv1.User{
		Id:            user.ID,
		Email:         user.Email,
		EmailVerified: user.EmailVerified,
		CreatedAt:     user.CreatedAt.Time.Format("2006-01-02T15:04:05Z"),
		UpdatedAt:     user.UpdatedAt.Time.Format("2006-01-02T15:04:05Z"),
	}

	if user.Image != nil {
		protoUser.Image = *user.Image
	}

	if user.Name != nil {
		protoUser.Name = *user.Name
	}

	protoUser.StripeCustomerId = user.StripeCustomerId

	return protoUser
}