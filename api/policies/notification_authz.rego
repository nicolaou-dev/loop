package opa.notification

import rego.v1

default result := {
    "allow": false,
    "status": 403,
    "message": "Access denied"
}

result := {
    "allow": true,
    "message": "Health check access granted"
} if {
    input.path == "/Health"
}

result := {
    "allow": true,
    "message": "OTP sending allowed - public endpoint for authentication"
} if {
    input.path == "/SendOTP"
}
