import { headers } from "next/headers";
import { Session, User } from "better-auth";

export async function getUserSession(): Promise<{
  session: Session;
  user: User & { isAnonymous?: boolean };
} | null> {
  const headersList = await headers();
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_AUTH_URL}/get-session`,
    {
      headers: headersList,
    },
  );

  if (!response.ok) {
    return null;
  }

  return await response.json();
}
