import { authClient } from "@/lib/auth-client";
import { makeUserClient } from "@/api/users";

export interface OTPAuthResult {
  success: boolean;
  error?: string;
}

export interface OTPSendResult extends OTPAuthResult {
  otpSent: boolean;
}

export interface OTPVerifyResult extends OTPAuthResult {
  token?: string;
}

export interface CreateUserResult extends OTPAuthResult {
  user?: any;
}

/**
 * Creates a user account if it doesn't exist
 */
export async function createUserIfNotExists(email: string, name?: string): Promise<CreateUserResult> {
  try {
    const userClient = makeUserClient();
    
    const response = await userClient.createUser({
      email: email.trim(),
      name: name || "",
    });

    // Check if user was returned
    if (response.user) {
      return { 
        success: true, 
        user: response.user
      };
    } else {
      return {
        success: false,
        error: "No user returned from create user API"
      };
    }
  } catch (error) {
    console.error("Failed to create user:", error);
    return {
      success: false,
      error: "Failed to create user account. Please try again."
    };
  }
}

/**
 * Sends OTP verification email to the provided email address
 */
export async function sendOTP(email: string): Promise<OTPSendResult> {
  try {
    // First, create the user if it doesn't exist
    const userResult = await createUserIfNotExists(email);
    
    if (!userResult.success) {
      return {
        success: false,
        otpSent: false,
        error: userResult.error || "Failed to create user account",
      };
    }

    // Then send the OTP
    const result = await authClient.emailOtp.sendVerificationOtp({
      email: email.trim(),
      type: "sign-in",
    });

    if (result.error) {
      return {
        success: false,
        otpSent: false,
        error: result.error.message || "Failed to send verification code. Please try again.",
      };
    }

    return {
      success: true,
      otpSent: true,
    };
  } catch (error) {
    console.error("Failed to send OTP:", error);
    return {
      success: false,
      otpSent: false,
      error: "Failed to send verification code. Please try again.",
    };
  }
}

/**
 * Verifies the OTP code and signs in the user
 */
export async function verifyOTP(email: string, otp: string): Promise<OTPVerifyResult> {
  try {
    const result = await authClient.signIn.emailOtp({
      email: email.trim(),
      otp: otp.trim(),
    });

    if (result.error) {
      return {
        success: false,
        error: result.error.message || "Invalid verification code. Please try again.",
      };
    }

    return {
      success: true,
      token: result.data?.token,
    };
  } catch (error) {
    console.error("Failed to verify OTP:", error);
    return {
      success: false,
      error: "Invalid verification code. Please try again.",
    };
  }
}

/**
 * Sets the authentication cookie for the local domain
 */
export async function setAuthCookie(token: string): Promise<OTPAuthResult> {
  try {
    const response = await fetch("/set-cookie", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ token }),
      credentials: "include",
    });

    if (!response.ok) {
      return {
        success: false,
        error: "Authentication setup failed. Please try again.",
      };
    }

    return { success: true };
  } catch (error) {
    console.error("Failed to set auth cookie:", error);
    return {
      success: false,
      error: "Authentication setup failed. Please try again.",
    };
  }
}

/**
 * Complete OTP authentication flow: verify OTP and set cookie
 */
export async function completeOTPAuth(email: string, otp: string): Promise<OTPAuthResult> {
  // Verify OTP
  const verifyResult = await verifyOTP(email, otp);
  if (!verifyResult.success || !verifyResult.token) {
    return verifyResult;
  }

  // Set cookie
  const cookieResult = await setAuthCookie(verifyResult.token);
  return cookieResult;
}