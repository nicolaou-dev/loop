"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { sendOTP, completeOTPAuth } from "@/lib/auth-otp";

interface OTPFormProps {
  onAuthSuccess?: () => void;
  submitButtonText?: string;
  emailPlaceholder?: string;
}

export function OTPForm({
  onAuthSuccess,
  submitButtonText = "Continue",
  emailPlaceholder = "Enter your email to login or signup",
}: OTPFormProps) {
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError("Please enter your email");
      return;
    }

    setLoading(true);
    setError("");

    const result = await sendOTP(email);

    if (result.success) {
      setOtpSent(true);
    } else {
      setError(result.error || "Failed to send verification code");
    }

    setLoading(false);
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp.trim()) {
      setError("Please enter the verification code");
      return;
    }

    setLoading(true);
    setError("");

    const result = await completeOTPAuth(email, otp);

    if (result.success) {
      if (onAuthSuccess) {
        onAuthSuccess();
      } else {
        router.push("/");
      }
    } else {
      setError(result.error || "Verification failed");
    }

    setLoading(false);
  };

  const handleResendOTP = async () => {
    setLoading(true);
    setError("");

    const result = await sendOTP(email);

    if (!result.success) {
      setError(result.error || "Failed to resend verification code");
    }

    setLoading(false);
  };

  return (
    <form
      onSubmit={!otpSent ? handleSendOTP : handleVerifyOTP}
      className="space-y-4"
    >
      {error && (
        <div className="text-red-500 text-sm bg-red-50 p-3 rounded-md">
          {error}
        </div>
      )}

      {!otpSent && (
        <Input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={emailPlaceholder}
          className="text-sm"
          required
          disabled={loading}
        />
      )}

      {otpSent && (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">
            We've sent a verification code to {email}
          </p>
          <InputOTP
            maxLength={6}
            value={otp}
            onChange={(value) => setOtp(value)}
            disabled={loading}
          >
            <InputOTPGroup>
              <InputOTPSlot index={0} />
            </InputOTPGroup>
            <InputOTPGroup>
              <InputOTPSlot index={1} />
            </InputOTPGroup>
            <InputOTPGroup>
              <InputOTPSlot index={2} />
            </InputOTPGroup>
            <InputOTPGroup>
              <InputOTPSlot index={3} />
            </InputOTPGroup>
            <InputOTPGroup>
              <InputOTPSlot index={4} />
            </InputOTPGroup>
            <InputOTPGroup>
              <InputOTPSlot index={5} />
            </InputOTPGroup>
          </InputOTP>
        </div>
      )}

      <Button
        type="submit"
        className="bg-blue-700 w-full"
        disabled={loading || (otpSent && otp.length !== 6)}
      >
        {loading
          ? otpSent
            ? "Verifying..."
            : "Sending..."
          : otpSent
            ? "Verify & Continue"
            : submitButtonText}
      </Button>

      {otpSent && (
        <div className="flex justify-between text-sm">
          <button
            type="button"
            onClick={() => {
              setOtpSent(false);
              setOtp("");
              setError("");
            }}
            className="text-blue-600 hover:underline"
            disabled={loading}
          >
            Change email
          </button>
          <button
            type="button"
            onClick={handleResendOTP}
            className="text-blue-600 hover:underline"
            disabled={loading}
          >
            {loading ? "Sending..." : "Resend code"}
          </button>
        </div>
      )}
    </form>
  );
}
