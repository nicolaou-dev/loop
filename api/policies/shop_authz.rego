package opa.shop

import rego.v1

default result := {
    "allow": false,
    "status": 403,
    "message": "Access denied"
}

# Permission mapping for shop operations
shop_permissions := {
    "/Create": "shop:create",
    "/Get": "shop:read", 
    "/GetById": "shop:read",
    "/GetProductCount": "shop:read",
    "/List": "shop:read",
    "/ListUserShops": "shop:read",
    "/ListBalanceTransactions": "shop:read",
    "/GetBalance": "shop:read",
    "/Update": "shop:update",
    "/Delete": "shop:delete",
}

# Allow health checks without any permissions
result := {
    "allow": true,
    "message": "Health check access granted"
} if {
    input.path == "/Health"
}


# General authentication required
shop_result := {
    "allow": false,
    "status": 401,
    "message": "Authentication required"
} if {
    input.path != "/Health"
}

# Allow operation if user has required permission
result := {
    "allow": true,
    "message": sprintf("Shop operation authorized: %v", [input.path])
} if {
    required_permission := shop_permissions[input.path]
    has_permission(required_permission)
}

# Reject with specific permission error
result := {
    "allow": false,
    "status": 403,
    "message": sprintf("Missing permission: %v required for this operation", [shop_permissions[input.path]])
} if {
    required_permission := shop_permissions[input.path]
    not has_permission(required_permission)
}

has_permission(permission) if {
    permission in input.permissions
}