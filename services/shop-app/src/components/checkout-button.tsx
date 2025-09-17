"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { initCustomCheckoutAction } from "@/lib/checkout-actions";

interface CheckoutButtonProps {
  shopId: string;
  cartId?: string;
}

export function CheckoutButton({ shopId, cartId }: CheckoutButtonProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleCheckout = async () => {
    setIsLoading(true);

    try {
      const result = await initCustomCheckoutAction(shopId, cartId);

      if (result.success) {
        router.push(`/checkout?checkoutId=${result.checkoutId}`);
      } else {
        console.error("Failed to initialize checkout:", result.error);
        // Could add toast notification here
      }
    } catch (error) {
      console.error("Checkout error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Button
      className="w-full bg-blue-700"
      onClick={handleCheckout}
      disabled={isLoading}
    >
      {isLoading ? "Initializing..." : "Continue to Checkout"}
    </Button>
  );
}
