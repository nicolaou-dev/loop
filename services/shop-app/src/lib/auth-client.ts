import { createAuthClient } from "better-auth/react";
import { anonymousClient, emailOTPClient } from "better-auth/client/plugins";
import { organizationClient } from "better-auth/client/plugins";
import { stripeClient } from "@better-auth/stripe/client";

export const authClient = createAuthClient({
  baseURL:
    process.env.NEXT_PUBLIC_AUTH_URL || "https://auth.loopmart.co/api/auth",
  plugins: [anonymousClient(), organizationClient(), stripeClient(), emailOTPClient()],
});

// Utility function to ensure user has an anonymous session
export async function ensureAnonymousSession() {
  const session = await authClient.getSession();

  if (!session.data?.user) {
    try {
      await authClient.signIn.anonymous();
    } catch (error) {
      console.error("Failed to create anonymous session:", error);
    }
  }

  return authClient.getSession();
}
