package opa.payment

import rego.v1

default result := {
    "allow": false,
    "status": 403,
    "message": "Access denied"
}

# Permission mapping for payment operations
payment_permissions := {
    "/ListUserPaymentMethods": "payment:list_methods",
    "/GetPaymentMethod": "payment:read_method",
}

# Allow health checks without any permissions
result := {
    "allow": true,
    "message": "Health check access granted"
} if {
    input.path == "/Health"
}

# General authentication required
payment_result := {
    "allow": false,
    "status": 401,
    "message": "Authentication required"
} if {
    input.path != "/Health"
}

# Allow operation if user has required permission
result := {
    "allow": true,
    "message": sprintf("Payment operation authorized: %v", [input.path])
} if {
    required_permission := payment_permissions[input.path]
    has_permission(required_permission)
}

# Reject with specific permission error
result := {
    "allow": false,
    "status": 403,
    "message": sprintf("Missing permission: %v required for this operation", [payment_permissions[input.path]])
} if {
    required_permission := payment_permissions[input.path]
    not has_permission(required_permission)
}

has_permission(permission) if {
    permission in input.permissions
}