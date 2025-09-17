package middleware

import (
	shopv1 "github.com/loopmart/loopmart/api/gen/shop/v1"
)

// Resource-based permission definitions

type Role string

const (
	RoleAnonymous Role = "anonymous"
	RoleCustomer  Role = "customer"
	RoleOwner     Role = "owner"
	RoleSystem    Role = "system"
)

type Resource string

const (
	ResourceProduct        Resource = "product"
	ResourceCart           Resource = "cart"
	ResourceOrder          Resource = "order"
	ResourceCheckout       Resource = "checkout"
	ResourceShop           Resource = "shop"
	ResourceConnectAccount Resource = "connect_account"
	ResourceAddress        Resource = "address"
	ResourceUser           Resource = "user"
)

type Action string

// Product actions
const (
	ActionProductCreate      Action = "product:create"
	ActionProductRead        Action = "product:read"
	ActionProductUpdate      Action = "product:update"
	ActionProductDelete      Action = "product:delete"
	ActionProductUploadImage Action = "product:upload_image"
)

// Cart actions
const (
	ActionCartSetLineItem Action = "cart:set_line_item"  // Replaces add/remove/update
	ActionCartRead        Action = "cart:read"
	ActionCartList        Action = "cart:list"
	ActionCartSync        Action = "cart:sync"
	ActionCartDelete      Action = "cart:delete"
)

// Order actions
const (
	ActionOrderCreate       Action = "order:create"
	ActionOrderRead         Action = "order:read"
	ActionOrderUpdateStatus Action = "order:update_status"
	ActionOrderRefund       Action = "order:refund"
)

// Checkout actions
const (
	ActionCheckoutCreateSession Action = "checkout:create_session"
	ActionCheckoutGet           Action = "checkout:get"
	ActionCheckoutProcess       Action = "checkout:process"
	ActionCheckoutComplete      Action = "checkout:complete"
	ActionCheckoutFulfill       Action = "checkout:fulfill"
	ActionCheckoutCreateSetup   Action = "checkout:create_setup"
	ActionCheckoutWebhook       Action = "checkout:webhook"
)

// Shop actions
const (
	ActionShopCreate Action = "shop:create"
	ActionShopRead   Action = "shop:read"
	ActionShopUpdate Action = "shop:update"
	ActionShopDelete Action = "shop:delete"
	ActionShopManage Action = "shop:manage" // For shop-specific management operations
)

// Connect Account actions
const (
	ActionConnectAccountCreateLink    Action = "connect_account:create_link"
	ActionConnectAccountGetStatus     Action = "connect_account:get_status"
	ActionConnectAccountCreateSession Action = "connect_account:create_session"
)

// Address actions
const (
	ActionAddressList   Action = "address:list"
	ActionAddressRead   Action = "address:read"
	ActionAddressCreate Action = "address:create"
	ActionAddressUpdate Action = "address:update"
	ActionAddressDelete Action = "address:delete"
)

// User actions
const (
	ActionUserRead   Action = "user:read"
	ActionUserCreate Action = "user:create"
)

// Payment actions
const (
	ActionPaymentMethodsList Action = "payment:list_methods"
	ActionPaymentMethodsRead Action = "payment:read_method"
)

// rolePermissions defines what permissions each role has
var rolePermissions = map[Role][]Action{
	RoleAnonymous: {
		ActionProductRead,
		ActionCartSetLineItem,
		ActionCartRead,
		ActionCartList,
		ActionCartSync,
		ActionOrderCreate,
		ActionOrderRead,
		ActionCheckoutCreateSession,
		ActionCheckoutGet,
		ActionCheckoutProcess,
		ActionCheckoutComplete,
		ActionCheckoutFulfill,
		ActionCheckoutCreateSetup,
		ActionShopRead,
		ActionUserCreate, // Allow guest user creation
	},
	RoleCustomer: {
		ActionProductRead,
		ActionCartSetLineItem,
		ActionCartRead,
		ActionCartList,
		ActionCartSync,
		ActionOrderCreate,
		ActionOrderRead,
		ActionCheckoutCreateSession,
		ActionCheckoutGet,
		ActionCheckoutProcess,
		ActionCheckoutComplete,
		ActionCheckoutFulfill,
		ActionCheckoutCreateSetup,
		ActionShopRead,
		ActionShopCreate,
		ActionUserRead,
		ActionUserCreate,
		ActionPaymentMethodsList,
		ActionPaymentMethodsRead,
		ActionAddressList,
		ActionAddressRead,
		ActionAddressCreate,
		ActionAddressUpdate,
		ActionAddressDelete,
	},
	RoleOwner: {
		ActionProductCreate,
		ActionProductRead,
		ActionProductUpdate,
		ActionProductDelete,
		ActionProductUploadImage,
		ActionCartSetLineItem,
		ActionCartRead,
		ActionCartList,
		ActionCartSync,
		ActionOrderCreate,
		ActionOrderRead,
		ActionOrderUpdateStatus,
		ActionOrderRefund,
		ActionCheckoutCreateSession,
		ActionCheckoutGet,
		ActionCheckoutProcess,
		ActionCheckoutComplete,
		ActionCheckoutFulfill,
		ActionCheckoutCreateSetup,
		ActionShopRead,
		ActionShopCreate,
		ActionShopUpdate,
		ActionShopDelete,
		ActionShopManage,
		ActionConnectAccountCreateLink,
		ActionConnectAccountGetStatus,
		ActionConnectAccountCreateSession,
		ActionUserRead,
		ActionUserCreate,
		ActionPaymentMethodsList,
		ActionPaymentMethodsRead,
		ActionAddressList,
		ActionAddressRead,
		ActionAddressCreate,
		ActionAddressUpdate,
		ActionAddressDelete,
	},
	RoleSystem: {
		ActionCheckoutWebhook,
		ActionCartDelete,
	},
}

// GetUserRole determines the user's role based on their authentication status and optional shop context
func GetUserRole(authUser *AuthUser, shop *shopv1.Shop) Role {
	if authUser == nil {
		return RoleAnonymous
	}

	if authUser.IsAnonymous {
		return RoleAnonymous
	}

	// Check if user owns the shop (when shop context is available)
	if shop != nil && authUser.ID == shop.OwnerId {
		return RoleOwner
	}

	// Default authenticated role
	return RoleCustomer
}

// GetPermissionsForRole returns all permissions for a given role
func GetPermissionsForRole(role Role) []string {
	permissions, exists := rolePermissions[role]
	if !exists {
		return []string{}
	}

	result := make([]string, len(permissions))
	for i, permission := range permissions {
		result[i] = string(permission)
	}

	return result
}
