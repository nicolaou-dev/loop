"use client";

import React, { createContext, useContext } from "react";
import { authClient } from "./auth-client";
import { Session, User } from "better-auth";

interface AuthContextType {
  user?: User;
  session?: Session;
  isAuthenticated: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { data } = authClient.useSession();

  // Sync carts when user becomes authenticated
  // useEffect(() => {
  //   console.log("AuthProvider useEffect triggered", {
  //     userId: data?.user?.id,
  //     sessionId: data?.session?.id,
  //     isAnonymous: data?.user?.isAnonymous,
  //   });
  //   const syncCartsOnAuth = async () => {
  //     // Only sync if user just became authenticated (not anonymous)
  //     if (data?.user && data?.session && !data.user.isAnonymous) {
  //       try {
  //         // Get all existing carts to find which shops need syncing
  //         const cartsResponse = await cartClient.listCarts({});
  //         const carts = cartsResponse.carts || [];
  //         console.log("Carts to sync:", carts);
  //
  //         // Call syncCart for each shop
  //         for (const cart of carts) {
  //           try {
  //             const result = await cartClient.syncCart({
  //               shopId: cart.shopId,
  //             });
  //             console.log(`Synced cart for shop ${cart.shopId}:`);
  //           } catch (error) {
  //             console.error(
  //               `Failed to sync cart for shop ${cart.shopId}:`,
  //               error,
  //             );
  //           }
  //         }
  //       } catch (error) {
  //         console.error("Failed to sync carts after authentication:", error);
  //       }
  //     }
  //   };
  //
  //   syncCartsOnAuth();
  // }, [data?.user?.id, data?.session?.id, data?.user, data?.session]); // Sync when user/session changes

  const signOut = async () => {
    try {
      await authClient.signOut();

      // Remove cookie on sign out
      await fetch("/api/remove-cookie", {
        method: "POST",
        credentials: "include",
      });
    } catch (error) {
      console.error("Failed to sign out:", error);
    }
  };

  const value = {
    session: data?.session,
    user: data?.user,
    isAuthenticated: !!data?.user && !!data.session && !data.user.isAnonymous,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
