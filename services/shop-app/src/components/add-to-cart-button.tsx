"use client";

import { useOptimistic, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { addToCartAction } from "@/lib/cart-actions";
import { Check, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { useShop } from "@/contexts/shop-context";
import { ProductVariant } from "@/lib/api-clients";

interface AddToCartButtonProps {
  variantId: string;
  productName: string;
  selectedOptions?: ProductVariant["selectedOptions"];
  className?: string;
  size?: "default" | "sm" | "lg" | "icon";
  quantity?: number;
}

type OptimisticState = {
  status: "idle" | "adding" | "added" | "error";
  message?: string;
};

export function AddToCartButton({
  variantId,
  productName,
  selectedOptions,
  className,
  size = "default",
  quantity = 1,
}: AddToCartButtonProps) {
  const { shop } = useShop();
  const [isPending, startTransition] = useTransition();

  const [optimisticState, addOptimistic] = useOptimistic<
    OptimisticState,
    OptimisticState
  >({ status: "idle" }, (_, newState) => newState);

  const handleAddToCart = () => {
    if (!shop) {
      toast.error("Shop not found");
      return;
    }

    startTransition(async () => {
      addOptimistic({ status: "added" });

      try {
        const result = await addToCartAction(
          shop.id,
          shop.slug,
          variantId,
          quantity,
        );

        if (result.success) {
          // Show toast notification with variant info
          const variantInfo = selectedOptions?.map(opt => opt.value).join(" • ") || "";
          const displayName = variantInfo ? `${productName} (${variantInfo})` : productName;
          
          toast.success(displayName, {
            description: "Added to cart",
            action: {
              label: "View Cart",
              onClick: () => {
                window.location.href = "/cart";
              },
            },
            actionButtonStyle: {
              backgroundColor: "#1447e6", // Green background
            },
            icon: <ShoppingCart className="h-4 w-4" />,
          });

          // Notify other components that cart was updated
          window.dispatchEvent(new CustomEvent("cartUpdated"));
        } else {
          const errorMessage = result.error || "Failed to add to cart";
          addOptimistic({
            status: "error",
            message: errorMessage,
          });

          // Show error toast
          toast.error("Failed to add to cart", {
            description: errorMessage,
          });

          // Reset to idle after showing error
          setTimeout(() => {
            startTransition(() => {
              addOptimistic({ status: "idle" });
            });
          }, 3000);
        }
      } catch {
        const errorMessage = "Something went wrong";
        addOptimistic({
          status: "error",
          message: errorMessage,
        });

        // Show error toast
        toast.error("Failed to add to cart", {
          description: errorMessage,
        });

        addOptimistic({ status: "idle" });
      }
    });
  };

  const getButtonContent = () => {
    switch (optimisticState.status) {
      case "added":
        return (
          <>
            <Check className="h-4 w-4" />
            Added!
          </>
        );
      case "error":
        return <>Try Again</>;
      default:
        return <>Add to cart</>;
    }
  };

  const getButtonVariant = () => {
    switch (optimisticState.status) {
      case "added":
        return "default" as const; // Success state
      case "error":
        return "destructive" as const;
      default:
        return "default" as const;
    }
  };

  return (
    <Button
      onClick={handleAddToCart}
      disabled={isPending}
      variant={getButtonVariant()}
      size={size}
      className={className}
      title={`Add ${productName} to cart`}
    >
      {getButtonContent()}
    </Button>
  );
}
