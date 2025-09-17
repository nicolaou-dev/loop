package opa.connect_account

import rego.v1

default result := {
    "allow": false,
    "status": 403,
    "message": "Access denied"
}

# Permission mapping for connect account operations
connect_account_permissions := {
    "/CreateConnectAccountLink": "connect_account:create_link",
    "/GetAccountStatus": "connect_account:get_status",
    "/CreateComponentSession": "connect_account:create_session",
}

# Allow health checks without any permissions
result := {
    "allow": true,
    "message": "Health check access granted"
} if {
    input.path == "/Health"
}

# General authentication required
connect_account_result := {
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
    "message": sprintf("Connect account operation authorized: %v", [input.path])
} if {
    input.user_id
    required_permission := connect_account_permissions[input.path]
    has_permission(required_permission)
}

# Reject with specific permission error - only if user is authenticated but lacks permission
result := {
    "allow": false,
    "status": 403,
    "message": sprintf("Missing permission: %v required for this operation", [connect_account_permissions[input.path]])
} if {
    input.user_id
    required_permission := connect_account_permissions[input.path]
    not has_permission(required_permission)
}

has_permission(permission) if {
    permission in input.permissions
}