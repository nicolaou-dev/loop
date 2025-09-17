package opa.order

import rego.v1

default result := {
    "allow": false,
    "status": 403,
    "message": "Order Access denied"
}

# Permission mapping for order operations
order_permissions := {
    "/CreateOrder": "order:create",
    "/GetOrder": "order:read",
    "/GetOrderByStripeSessionID": "order:read",
    "/ListOrders": "order:read",
    "/UpdateOrderStatus": "order:update_status",
    "/ListUserOrders": "order:read",
    "/RefundOrder": "order:refund",
}

# Allow health checks without any permissions
result := {
    "allow": true,
    "message": "Health check access granted"
} if {
    input.path == "/Health"
}

# General authentication required
result := {
    "allow": false,
    "status": 401,
    "message": "Authentication required"
} if {
    not input.user_id
    input.path != "/Health"
}

# Allow operation if user has required permission
result := {
    "allow": true,
    "message": sprintf("Order operation authorized: %v", [input.path])
} if {
    input.user_id
    required_permission := order_permissions[input.path]
    has_permission(required_permission)
}

# Reject with specific permission error - only if user is authenticated but lacks permission
result := {
    "allow": false,
    "status": 403,
    "message": sprintf("Missing permission: %v required for this operation", [order_permissions[input.path]])
} if {
    input.user_id
    required_permission := order_permissions[input.path]
    not has_permission(required_permission)
}

has_permission(permission) if {
    permission in input.permissions
}
