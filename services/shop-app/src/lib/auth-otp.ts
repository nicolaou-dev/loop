import { authClient } from "@/lib/auth-client";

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

/**
 * Sends OTP verification email to the provided email address
 */
export async function sendOTP(email: string): Promise<OTPSendResult> {
  try {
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
    const response = await fetch("/api/set-cookie", {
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