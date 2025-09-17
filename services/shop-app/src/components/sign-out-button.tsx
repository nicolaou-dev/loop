"use client";

import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";

export function SignOutButton() {
  const { signOut } = useAuth();

  const handleSignOut = async () => {
    try {
      await signOut();
      window.location.href = "/";
    } catch (error) {
      console.error("Failed to sign out:", error);
    }
  };

  return (
    <Button
      onClick={handleSignOut}
      asChild
      variant="ghost"
    >
      <div className="flex items-center text-gray-500">
        <LogOut />
        <span>Sign Out</span>
      </div>
    </Button>
  );
}

