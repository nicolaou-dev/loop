package opa.finance

import rego.v1

default result := {
    "allow": false,
    "status": 403,
    "message": "Access denied"
}

# Permission mapping for finance operations
finance_permissions := {
    "/ExportBalances": "shop:manage",
}

# General authentication required
finance_result := {
    "allow": false,
    "status": 401,
    "message": "Authentication required"
} if {
    input.path in finance_permissions
    not input.authenticated
}

# Allow operation if user has required permission
result := {
    "allow": true,
    "message": sprintf("Finance operation authorized: %v", [input.path])
} if {
    required_permission := finance_permissions[input.path]
    has_permission(required_permission)
    input.shop_id != ""
}

# Reject with specific permission error
result := {
    "allow": false,
    "status": 403,
    "message": sprintf("Missing permission: %v required for this operation", [finance_permissions[input.path]])
} if {
    required_permission := finance_permissions[input.path]
    not has_permission(required_permission)
}

# Reject if shop_id is missing
result := {
    "allow": false,
    "status": 400,
    "message": "Shop ID is required for finance operations"
} if {
    input.path in finance_permissions
    input.shop_id == ""
}

has_permission(permission) if {
    permission in input.permissions
}