package user

import (
	"context"
	"database/sql"
	"fmt"

	"connectrpc.com/connect"
	userv1 "github.com/loopmart/loopmart/api/gen/user/v1"
	"github.com/loopmart/loopmart/api/internal/middleware"
)

func (s *UserService) GetUser(
	ctx context.Context,
	req *connect.Request[userv1.GetUserRequest],
) (*connect.Response[userv1.GetUserResponse], error) {
	var userID string
	
	// Check if user ID is provided in the request (to avoid cyclic dependencies)
	if req.Msg.UserId != nil && *req.Msg.UserId != "" {
		userID = *req.Msg.UserId
	} else {
		// Fall back to auth context
		authCtx, err := middleware.GetAuthContext(ctx)
		if err != nil {
			return nil, connect.NewError(connect.CodeUnauthenticated, err)
		}
		if authCtx.User == nil || authCtx.User.Id == "" {
			return nil, connect.NewError(connect.CodeUnauthenticated, fmt.Errorf("no user ID available"))
		}
		userID = authCtx.User.Id
	}

	user, err := s.queries.GetUser(ctx, userID)
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, connect.NewError(connect.CodeNotFound, fmt.Errorf("user not found"))
		}
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to get user: %w", err))
	}

	return connect.NewResponse(&userv1.GetUserResponse{
		User: dbUserToProto(user),
	}), nil
}

