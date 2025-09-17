package checkout

func getStringValue(s *string) string {
	if s != nil {
		return *s
	}
	return ""
}