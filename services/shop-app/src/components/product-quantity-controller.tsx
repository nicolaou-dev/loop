"use client";

import { useState } from "react";
import { QuantitySelector } from "@/components/quantity-selector";
import { AddToCartButton } from "@/components/add-to-cart-button";
import { ProductVariant } from "@/lib/api-clients";

interface ProductQuantityControllerProps {
  variantId: string;
  productName: string;
  selectedOptions?: ProductVariant["selectedOptions"];
}

export function ProductQuantityController({
  variantId,
  productName,
  selectedOptions,
}: ProductQuantityControllerProps) {
  const [quantity, setQuantity] = useState(1);

  return (
    <div>
      <p className="text-xs mb-1 font-medium">Quantity</p>
      <QuantitySelector initialQuantity={1} onChange={setQuantity} />

      <AddToCartButton
        variantId={variantId}
        productName={productName}
        selectedOptions={selectedOptions}
        quantity={quantity}
        className="w-full bg-blue-700 mt-8"
        size="lg"
      />
    </div>
  );
}
