package notification

import (
	"context"

	"connectrpc.com/connect"
	notificationv1 "github.com/loopmart/loopmart/api/gen/notification/v1"
)

// Health performs health checks for the notification service
func (s *NotificationService) Health(
	ctx context.Context,
	req *connect.Request[notificationv1.HealthRequest],
) (*connect.Response[notificationv1.HealthResponse], error) {
	details := make(map[string]string)

	// Add service info
	details["service"] = "notification"
	details["version"] = "1.0.0"

	return connect.NewResponse(&notificationv1.HealthResponse{
		Status:  "healthy",
		Details: details,
	}), nil
}

