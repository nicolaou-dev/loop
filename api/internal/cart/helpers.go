package cart

import (
	"strconv"
	"time"

	"google.golang.org/protobuf/types/known/timestamppb"
)

// int64Any safely parses a string to int64, returning 0 on error
func int64Any(s string) int64 {
	i, _ := strconv.ParseInt(s, 10, 64)
	return i
}

// tsAny converts a unix timestamp string to a protobuf Timestamp
func tsAny(s string) *timestamppb.Timestamp {
	sec, _ := strconv.ParseInt(s, 10, 64)
	return timestamppb.New(time.Unix(sec, 0))
}

// min returns the smaller of two integers
func min(a, b int) int {
	if a < b {
		return a
	}
	return b
}