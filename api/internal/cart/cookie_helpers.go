package cart

import (
	"fmt"
	"net/http"
	"net/url"
	"time"

	"connectrpc.com/connect"
)

const cookieTTL = 30 * 24 * time.Hour // 30 days

// readCookieForShop reads the cart cookie for a specific shop
func readCookieForShop(shopID string, header http.Header) string {
	cookieName := fmt.Sprintf("cart_%s", url.PathEscape(shopID))

	// Use standard library to parse cookies properly
	req := &http.Request{Header: header}
	for _, cookie := range req.Cookies() {
		if cookie.Name == cookieName {
			return cookie.Value
		}
	}
	return ""
}

// setCookieForShop sets the cart cookie for a specific shop in the response
func setCookieForShop(shopID, cartID string, header http.Header) {
	cookieName := fmt.Sprintf("cart_%s", url.PathEscape(shopID))
	cookie := &http.Cookie{
		Name:     cookieName,
		Value:    cartID,
		Path:     "/",
		MaxAge:   int(cookieTTL.Seconds()),
		HttpOnly: true,
		SameSite: http.SameSiteNoneMode,
		Secure:   true, // Should be true in production
	}

	header.Add("Set-Cookie", cookie.String())
}

// deleteCookieForShop deletes the cart cookie for a specific shop
func deleteCookieForShop(shopID string, header http.Header) {
	cookieName := fmt.Sprintf("cart_%s", url.PathEscape(shopID))
	cookie := &http.Cookie{
		Name:     cookieName,
		Value:    "",
		Path:     "/",
		MaxAge:   -1, // Delete the cookie
		HttpOnly: true,
		SameSite: http.SameSiteNoneMode,
		Secure:   true,
	}

	header.Add("Set-Cookie", cookie.String())
}

// readCookieFromConnectRequest reads cart cookie from a connect request
func readCookieFromConnectRequest[T any](shopID string, req *connect.Request[T]) string {
	return readCookieForShop(shopID, req.Header())
}
