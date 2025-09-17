package opa.user

import rego.v1

default result := {
    "allow": false,
    "status": 403,
    "message": "Access denied"
}

# Permission mapping for user operations
user_permissions := {
    "/GetUser": "user:read",
    "/CreateUser": "user:create",
    "/ListUserPaymentMethods": "user:payment_methods",
}

# Allow health checks without any permissions
result := {
    "allow": true,
    "message": "Health check access granted"
} if {
    input.path == "/Health"
}

# Allow service-to-service calls
result := {
    "allow": true,
    "message": "Service-to-service access granted"
} if {
    input.service_to_service == true
}

# Allow operation if user has required permission
result := {
    "allow": true,
    "message": sprintf("User operation authorized: %v", [input.path])
} if {
    required_permission := user_permissions[input.path]
    has_permission(required_permission)
}

# Reject with specific permission error
result := {
    "allow": false,
    "status": 403,
    "message": sprintf("Missing permission: %v required for this operation", [user_permissions[input.path]])
} if {
    required_permission := user_permissions[input.path]
    not has_permission(required_permission)
}

has_permission(permission) if {
    permission in input.permissions
}