import Link from "next/link";
import { UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getUserSession } from "@/lib/session";
import { SignOutButton } from "@/components/sign-out-button";

export default async function ProfilePage() {
  const userSession = await getUserSession();
  const user = userSession?.user;

  const isLoggedIn =
    !!userSession?.user?.email && !userSession?.user?.isAnonymous;
  return (
    <div className="min-h-screen bg-white px-6">
      <div className="container mx-auto py-16 flex items-center justify-center">
        <div className="text-center max-w-md">
          {isLoggedIn && user ? (
            // Logged in user view
            <>
              <div className="w-15 h-15 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="font-medium text-gray-500">
                  {user.name.charAt(0).toUpperCase()}
                </span>
              </div>
              <h1 className="font-medium mb-6">{user.email}</h1>
              <SignOutButton />
            </>
          ) : (
            // Not logged in view
            <>
              <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <UserRound className="text-gray-500" />
              </div>
              <h1 className="font-medium mb-2">Sign in or create an account</h1>
              <p className="text-gray-600 text-sm mb-8 leading-relaxed">
                Browse your favorite shop, enjoy fast checkout, and easily track
                your orders.
              </p>
              <Button asChild className="bg-blue-700 w-4/5">
                <Link href="/signin">Sign In</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
