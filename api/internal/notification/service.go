package notification

import (
	"fmt"

	"github.com/loopmart/loopmart/api/gen/notification/v1/notificationv1connect"
	"github.com/loopmart/loopmart/api/internal/shared/config"
	"github.com/mailgun/mailgun-go/v4"
)

// NotificationService handles notification operations
type NotificationService struct {
	mg  *mailgun.MailgunImpl
	cfg *config.NotificationConfig
}

// NewNotificationService creates a new notification service
func NewNotificationService(cfg *config.NotificationConfig) *NotificationService {
	mg := mailgun.NewMailgun(
		cfg.MailgunDomain,
		cfg.MailgunAPIKey,
	)

	mg.SetAPIBase("https://api.eu.mailgun.net/v3")

	return &NotificationService{
		mg:  mg,
		cfg: cfg,
	}
}

var _ notificationv1connect.NotificationServiceHandler = (*NotificationService)(nil)

type EmailTemplate struct {
	Subject  string
	TextBody string
	HTMLBody string
}

// Default email template for OTP
func (s *NotificationService) getEmailTemplate() *EmailTemplate {
	return &EmailTemplate{
		Subject:  "Your Sign In Code",
		TextBody: "Your verification code is: {{.otp}}",
		HTMLBody: `
			<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
				<h2>Your Verification Code</h2>
				<p>Use the following code to sign in:</p>
				<div style="background-color: #f4f4f4; padding: 20px; text-align: center; font-size: 24px; font-weight: bold; letter-spacing: 4px; border-radius: 8px;">
					{{.otp}}
				</div>
				<p style="color: #666; font-size: 14px; margin-top: 20px;">
					This code will expire in 10 minutes. If you didn't request this code, please ignore this email.
				</p>
			</div>
		`,
	}
}

// Get email sender configuration
func (s *NotificationService) getFromEmail() string {
	return fmt.Sprintf("noreply@%s", s.cfg.MailgunDomain)
}

func (s *NotificationService) getFromName() string {
	return "Loopmart"
}
