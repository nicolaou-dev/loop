package opa.cart

import rego.v1

default result := {
    "allow": false,
    "status": 403,
    "message": "Access denied"
}

# Permission mapping for cart operations
cart_permissions := {
    "/SetLineItem": "cart:set_line_item",
    "/GetCart": "cart:read",
    "/ListCarts": "cart:list",
    "/DeleteCart": "cart:delete",
    "/SyncCart": "cart:sync",
}

# Allow health checks without any permissions
result := {
    "allow": true,
    "message": "Health check access granted"
} if {
    input.path == "/Health"
}

# Allow operation if user has required permission
result := {
    "allow": true,
    "message": sprintf("Cart operation authorized: %v", [input.path])
} if {
    required_permission := cart_permissions[input.path]
    has_permission(required_permission)
}

# Reject with specific permission error
result := {
    "allow": false,
    "status": 403,
    "message": sprintf("Missing permission: %v required for this operation", [cart_permissions[input.path]])
} if {
    required_permission := cart_permissions[input.path]
    not has_permission(required_permission)
}


has_permission(permission) if {
    permission in input.permissions
}
