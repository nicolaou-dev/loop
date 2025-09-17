"use client";

import { useState } from "react";
import { Product, ProductVariant } from "@/lib/api-clients";
import { VariantSelector } from "@/components/variant-selector";
import { ProductQuantityController } from "@/components/product-quantity-controller";
import { formatEuroPrice } from "@/lib/price-utils";
import { useRouter, useSearchParams } from "next/navigation";

interface ProductWithVariantsProps {
  product: Product;
  variants: ProductVariant[];
  hasVariants: boolean;
  selectedVariantId?: string;
  shopSlug: string;
}

export function ProductWithVariants({
  product,
  variants,
  hasVariants,
  selectedVariantId,
  shopSlug,
}: ProductWithVariantsProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const initialVariant = selectedVariantId 
    ? variants.find(v => v.id === selectedVariantId) || variants[0]
    : variants[0];
    
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant>(
    initialVariant,
  );

  const handleVariantChange = (variant: ProductVariant) => {
    setSelectedVariant(variant);
    
    // Get current variant from URL
    const currentUrlVariant = searchParams.get('variant');
    
    // Only update URL if the variant actually changed
    if (variant.id !== currentUrlVariant) {
      // Use replace instead of push to avoid extra history entries
      router.replace(`/s/${shopSlug}/products/${product.slug}?variant=${variant.id}`, { scroll: false });
    }
  };

  return (
    <>
      <div className="text-sm font-semibold text-primary mt-2 mb-6">
        {formatEuroPrice(selectedVariant.price || BigInt(0))}
      </div>

      {hasVariants && variants.length > 1 && (
        <VariantSelector
          variants={variants}
          selectedVariantId={selectedVariant.id}
          onVariantChange={handleVariantChange}
          className="mb-8"
        />
      )}

      <ProductQuantityController
        variantId={selectedVariant.id}
        productName={product.name}
        selectedOptions={selectedVariant.selectedOptions}
      />
    </>
  );
}

