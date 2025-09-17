"use client";

import ProductForm, { FormValues } from "@/components/product-form";
import { useData } from "vike-react/useData";
import { Data } from "./+data";
import { useState } from "react";
import { usePageContext } from "vike-react/usePageContext";
import { navigate } from "vike/client/router";
import { makeProductClient } from "@/api/products";
import { parseEuroStringToCents } from "@/lib/price-utils";

export default function ProductEditPage() {
  const { product, error: fetchError } = useData<Data>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pageContext = usePageContext();
  const productId = pageContext.routeParams?.id;
  const shopSlug = pageContext.routeParams?.['shop-slug'] || 'admin';

  const client = makeProductClient(undefined, shopSlug);

  async function onSubmit(values: FormValues) {
    if (!productId) return;

    setIsSubmitting(true);
    setError(null);

    try {
      // Convert euro strings to cents
      const priceCents = parseEuroStringToCents(values.price);

      // Transform variants for API
      const variants = values.hasVariants ? values.variants.map(variant => {
        return {
          id: variant.id || undefined, // Include ID for existing variants
          price: BigInt(parseEuroStringToCents(variant.price)),
          selectedOptions: variant.selectedOptions,
        };
      }) : [];

      const response = await client.update({
        id: productId,
        name: values.name,
        price: BigInt(priceCents),
        description: values.description,
        variants,
      });

      if (response.product) {
        navigate(`/${shopSlug}/products`);
      } else {
        setError("Failed to update product");
      }
    } catch (err) {
      console.error("Error updating product:", err);
      setError("Failed to update product");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (fetchError) {
    return <div className="p-4 border rounded bg-red-50 text-red-600">{fetchError}</div>;
  }

  return (
    <>
      {error && <div className="p-4 mb-4 border rounded bg-red-50 text-red-600">{error}</div>}

      <ProductForm
        defaultValues={product || {}}
        isEditMode={true}
        pageTitle={product?.name}
        onSubmit={onSubmit}
        isSubmitting={isSubmitting}
        productId={productId}
        shopSlug={shopSlug}
        currentImageUrl={product?.imageUrl}
      />
    </>
  );
}
