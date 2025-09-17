"use client";

import ProductForm, { FormValues } from "@/components/product-form";
import { useState } from "react";
import { navigate } from "vike/client/router";
import { makeProductClient } from "@/api/products";
import { usePageContext } from "vike-react/usePageContext";
import { parseEuroStringToCents } from "@/lib/price-utils";

export default function ProductCreatePage() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pageContext = usePageContext();
  const shopSlug = pageContext.routeParams?.['shop-slug'] || 'admin';

  const client = makeProductClient(undefined, shopSlug);

  const defaultValues = {
    name: "",
    description: "",
    status: "draft",
    channels: ["online"],
    type: "",
    brand: "",
    price: "",
    comparePrice: "",
    hasVariants: false,
    variants: [],
  } satisfies FormValues;

  async function onSubmit(values: FormValues) {
    setIsSubmitting(true);
    setError(null);

    try {
      // Convert euro strings to cents
      const priceCents = parseEuroStringToCents(values.price);

      // Transform variants for API
      const variants = values.hasVariants ? values.variants.map(variant => {
        return {
          price: BigInt(parseEuroStringToCents(variant.price)),
          selectedOptions: variant.selectedOptions,
        };
      }) : [];

      const response = await client.create({
        name: values.name,
        description: values.description,
        price: BigInt(priceCents),
        variants,
      });

      if (response.product) {
        navigate(`/${shopSlug}/products`);
      } else {
        setError("Failed to create product");
      }
    } catch (err) {
      console.error("Error creating product:", err);
      setError("Failed to create product. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      {error && <div className="p-4 mb-4 border rounded bg-red-50 text-red-600">{error}</div>}

      <ProductForm
        defaultValues={defaultValues}
        isEditMode={false}
        pageTitle="Create Product"
        onSubmit={onSubmit}
        isSubmitting={isSubmitting}
      />
    </>
  );
}
