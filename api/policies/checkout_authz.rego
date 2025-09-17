package opa.checkout

import rego.v1

default result := {
    "allow": false,
    "status": 403,
    "message": "Access denied"
}

# Permission mapping for checkout operations
checkout_permissions := {
    "/CreateCheckoutSession": "checkout:create_session",
    "/GetCheckout": "checkout:get",
    "/ProcessCheckout": "checkout:process",
    "/CompleteCheckout": "checkout:complete",
    "/FulfillCheckout": "checkout:fulfill",
    "/CreateSetupIntent": "checkout:create_setup",
    "/HandleStripeWebhook": "checkout:webhook",
}

# Allow webhook requests without any permissions (Stripe webhooks, etc.)
result := {
    "allow": true,
    "message": "Webhook access granted"
} if {
    startswith(input.path, "/webhook")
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
    "message": sprintf("Checkout operation authorized: %v", [input.path])
} if {
    required_permission := checkout_permissions[input.path]
    has_permission(required_permission)
}

# Reject with specific permission error
result := {
    "allow": false,
    "status": 403,
    "message": sprintf("Missing permission: %v required for this operation", [checkout_permissions[input.path]])
} if {
    required_permission := checkout_permissions[input.path]
    not has_permission(required_permission)
    not startswith(input.path, "/webhook")
}


has_permission(permission) if {
    permission in input.permissions
}
