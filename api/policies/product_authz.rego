package opa.product

import rego.v1

default result := {
    "allow": false,
    "status": 403,
    "message": "Access denied"
}

# Permission mapping for product operations
product_permissions := {
    "/Create": "product:create",
    "/Get": "product:read", 
    "/GetBySlug": "product:read",
    "/GetVariant": "product:read",
    "/List": "product:read",
    "/Update": "product:update",
    "/Delete": "product:delete",
    "/UploadImage": "product:upload_image",
}

# Allow health checks without any permissions
result := {
    "allow": true,
    "message": "Health check access granted"
} if {
    input.path == "/Health"
}

# General authentication required
product_result := {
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
    "message": sprintf("Product operation authorized: %v", [input.path])
} if {
    input.user_id
    required_permission := product_permissions[input.path]
    has_permission(required_permission)
}

# Reject with specific permission error - only if user is authenticated but lacks permission
result := {
    "allow": false,
    "status": 403,
    "message": sprintf("Missing permission: %v required for this operation", [product_permissions[input.path]])
} if {
    input.user_id
    required_permission := product_permissions[input.path]
    not has_permission(required_permission)
}

has_permission(permission) if {
    permission in input.permissions
}
