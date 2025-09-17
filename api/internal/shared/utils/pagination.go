package utils

import (
	"encoding/base64"
	"fmt"
	"strconv"
	"strings"
)

// EncodePageToken creates a page token from offset
func EncodePageToken(offset int) string {
	if offset == 0 {
		return ""
	}
	return base64.URLEncoding.EncodeToString([]byte(fmt.Sprintf("offset:%d", offset)))
}

// DecodePageToken extracts offset from page token
func DecodePageToken(token string) (int, error) {
	if token == "" {
		return 0, nil
	}
	
	decoded, err := base64.URLEncoding.DecodeString(token)
	if err != nil {
		return 0, fmt.Errorf("invalid page token")
	}
	
	parts := strings.Split(string(decoded), ":")
	if len(parts) != 2 || parts[0] != "offset" {
		return 0, fmt.Errorf("invalid page token format")
	}
	
	offset, err := strconv.Atoi(parts[1])
	if err != nil {
		return 0, fmt.Errorf("invalid offset value")
	}
	
	return offset, nil
}