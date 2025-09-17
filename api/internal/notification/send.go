package notification

import (
	"bytes"
	"context"
	"fmt"
	"text/template"
	"time"

	"connectrpc.com/connect"
	notificationv1 "github.com/loopmart/loopmart/api/gen/notification/v1"
	"github.com/mailgun/mailgun-go/v4"
)

// SendOTP sends an email OTP notification
func (s *NotificationService) SendOTP(
	ctx context.Context,
	req *connect.Request[notificationv1.SendOTPRequest],
) (*connect.Response[notificationv1.SendOTPResponse], error) {
	providerMessage, providerID, status, err := s.sendEmail(ctx, req.Msg)

	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, err)
	}

	return connect.NewResponse(&notificationv1.SendOTPResponse{
		Status:     status,
		Message:    &providerMessage,
		ProviderId: &providerID,
	}), nil
}

// sendEmail sends an email OTP via Mailgun
func (s *NotificationService) sendEmail(
	ctx context.Context,
	req *notificationv1.SendOTPRequest,
) (string, string, notificationv1.SendStatus, error) {
	tmpl := s.getEmailTemplate()

	templateData := map[string]string{
		"otp": req.Otp,
	}

	htmlTemplate, err := template.New("html").Parse(tmpl.HTMLBody)
	if err != nil {
		return fmt.Sprintf("Failed to parse HTML template: %v", err), "", notificationv1.SendStatus_SEND_STATUS_FAILED, err
	}
	var htmlBuf bytes.Buffer
	if err := htmlTemplate.Execute(&htmlBuf, templateData); err != nil {
		return fmt.Sprintf("Failed to execute HTML template: %v", err), "", notificationv1.SendStatus_SEND_STATUS_FAILED, err
	}
	htmlContent := htmlBuf.String()

	textTemplate, err := template.New("text").Parse(tmpl.TextBody)
	if err != nil {
		return fmt.Sprintf("Failed to parse text template: %v", err), "", notificationv1.SendStatus_SEND_STATUS_FAILED, err
	}
	var textBuf bytes.Buffer
	if err := textTemplate.Execute(&textBuf, templateData); err != nil {
		return fmt.Sprintf("Failed to execute text template: %v", err), "", notificationv1.SendStatus_SEND_STATUS_FAILED, err
	}
	textContent := textBuf.String()

	message := mailgun.NewMessage(
		fmt.Sprintf("%s <%s>", s.getFromName(), s.getFromEmail()),
		tmpl.Subject,
		textContent,
		req.Email,
	)

	message.SetHTML(htmlContent)

	ctx, cancel := context.WithTimeout(ctx, 30*time.Second)
	defer cancel()

	resp, id, err := s.mg.Send(ctx, message)

	if err != nil {
		return fmt.Sprintf("Failed to send email: %v", err), "", notificationv1.SendStatus_SEND_STATUS_FAILED, err
	}

	return fmt.Sprintf("Message sent successfully. Response: %s", resp), id, notificationv1.SendStatus_SEND_STATUS_SUCCESS, nil
}
