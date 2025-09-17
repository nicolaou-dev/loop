import { createAuthClient } from "better-auth/react";
import { stripeClient } from "@better-auth/stripe/client";
import { emailOTPClient } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  baseURL: "https://auth.loopmart.co/api/auth",
  plugins: [stripeClient(), emailOTPClient()],
});
