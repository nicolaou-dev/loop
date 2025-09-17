package jobs

import (
	"fmt"
)

const (
	TypeProcessCheckoutSession = "checkout:process_session"
)

type ProcessCheckoutSessionPayload struct {
	SessionID          string `json:"session_id"`
	ConnectedAccountID string `json:"connected_account_id"`
}

func NewProcessCheckoutSessionTask(sessionID, connectedAccountID string) (*ProcessCheckoutSessionPayload, error) {
	if sessionID == "" {
		return nil, fmt.Errorf("session_id cannot be empty")
	}
	if connectedAccountID == "" {
		return nil, fmt.Errorf("connected_account_id cannot be empty")
	}

	return &ProcessCheckoutSessionPayload{
		SessionID:          sessionID,
		ConnectedAccountID: connectedAccountID,
	}, nil
}