"use client";

import { useOptimistic, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Minus, Plus, Trash2, Loader2 } from "lucide-react";
import {
  updateCartQuantityAction,
  removeFromCartAction,
} from "@/lib/cart-actions";
import { CartItem } from "@buf/loopmart_loopmart.bufbuild_es/cart/v1/cart_pb";
import Link from "next/link";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import { formatEuroPrice } from "@/lib/price-utils";

interface CartItemCardProps {
  item: CartItem;
  shopId: string;
  shopSlug: string;
}

type OptimisticState = {
  quantity: number;
  isRemoving: boolean;
};

export function CartItemCard({ item, shopId, shopSlug }: CartItemCardProps) {
  const [, startTransition] = useTransition();

  const [optimisticState, updateOptimistic] = useOptimistic<
    OptimisticState,
    Partial<OptimisticState>
  >(
    {
      quantity: item.quantity,
      isRemoving: false,
    },
    (current, update) => ({ ...current, ...update }),
  );

  const updateQuantity = (newQuantity: number) => {
    if (newQuantity < 1) return;

    startTransition(async () => {
      updateOptimistic({ quantity: newQuantity });

      try {
        const result = await updateCartQuantityAction(
          shopId,
          shopSlug,
          item.variantId,
          newQuantity,
        );

        if (result.success) {
          // Notify cart indicator to refresh
          window.dispatchEvent(new CustomEvent("cartUpdated"));
        } else {
          // Revert on error
          updateOptimistic({ quantity: item.quantity });
        }
      } catch {
        // Revert on error
        updateOptimistic({ quantity: item.quantity });
      }
    });
  };

  const removeItem = () => {
    startTransition(async () => {
      updateOptimistic({ isRemoving: true });

      try {
        const result = await removeFromCartAction(
          shopId,
          shopSlug,
          item.variantId,
        );

        if (result.success) {
          // Let the page refresh handle the removal
          window.dispatchEvent(new CustomEvent("cartUpdated"));
        } else {
          updateOptimistic({ isRemoving: false });
        }
      } catch {
        updateOptimistic({ isRemoving: false });
      }
    });
  };


  if (optimisticState.isRemoving) {
    return (
      <div className="bg-muted rounded-lg p-4 opacity-50 transition-opacity">
        <div className="flex items-center justify-center h-15">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          <span className="ml-2 text-muted-foreground">Removing item...</span>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex gap-4 items-center">
        {/* Product Image */}
        <div className="w-15 h-15 bg-muted rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden">
          <img
            src={getCloudinaryUrl(
              item.imageUrl,
              "c_fit,w_500,h_500,q_auto,f_auto",
            )}
            alt={item.productName}
            className="w-full h-full object-contain"
          />
        </div>

        {/* Product Info */}
        <div className="flex-1 min-w-0">
          <Link
            href={`/s/${shopSlug}/products/${item.productSlug}?variant=${item.variantId}`}
            className="hover:text-primary transition-colors"
          >
            <h3 className="text-sm truncate font-medium">{item.productName}</h3>
          </Link>
          
          {/* Variant Options */}
          {item.selectedOptions && item.selectedOptions.length > 0 && (
            <p className="text-xs text-muted-foreground mt-1">
              {item.selectedOptions.map((opt) => opt.value).join(" • ")}
            </p>
          )}

          {/* Quantity Controls */}
          <div className="flex items-center gap-2 mt-2">
            <Button
              variant="secondary"
              size="icon"
              className="h-6 w-6"
              onClick={() => updateQuantity(optimisticState.quantity - 1)}
              disabled={optimisticState.quantity <= 1}
            >
              <Minus className="h-3 w-3 text-gray-500" />
            </Button>

            <span className="min-w-[1rem] text-center text-xs">
              {optimisticState.quantity}
            </span>

            <Button
              variant="secondary"
              size="icon"
              className="h-6 w-6"
              onClick={() => updateQuantity(optimisticState.quantity + 1)}
            >
              <Plus className="h-3 w-3 text-gray-500" />
            </Button>
          </div>
        </div>

        {/* Price and Remove */}
        <div className="text-right flex flex-col justify-between">
          <p className="font-medium text-sm">{formatEuroPrice(item.totalPrice || 0)}</p>

          <Button
            variant="ghost"
            size="sm"
            onClick={removeItem}
            disabled={optimisticState.isRemoving}
            className="text-destructive hover:text-destructive self-end"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
