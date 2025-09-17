import { PageContextServer } from "vike/types";
import { makeProductClient } from "@/api/products";
import { FormValues } from "@/components/product-form";
import { centsToEuros } from "@/lib/price-utils";

export { data };
export type Data = Awaited<ReturnType<typeof data>>;

async function data(pageContext: PageContextServer) {
  const productId = pageContext.routeParams?.id;
  const shopSlug = pageContext.routeParams?.["shop-slug"];
  const productClient = makeProductClient(pageContext.headers?.cookie, shopSlug);

  try {
    const response = await productClient.get({ id: productId });
    const product = response.product;

    if (!product) {
      return {
        product: null,
        error: "Product not found",
      };
    }
    console.log("Fetched product:", product);

    // Transform the product data to match the form schema
    // For variant-centric products, we need to get base price from the first variant or use the product price
    let price = "";
    if (product.price) {
      // Product now has price as int64 cents
      price = centsToEuros(product.price).toString();
    } else if (product.hasVariants && product.variants && product.variants.length > 0) {
      // Use first variant price as base price for form
      const firstVariant = product.variants[0];
      if (firstVariant.price) {
        price = centsToEuros(firstVariant.price).toString();
      }
    }

    // Transform variants
    const variants =
      product.variants?.map((variant) => {
        let variantPrice = "";
        if (variant.price) {
          variantPrice = centsToEuros(variant.price).toString();
        }

        return {
          id: variant.id,
          price: variantPrice,
          selectedOptions:
            variant.selectedOptions?.map((option) => ({
              name: option.name,
              value: option.value,
            })) || [],
        };
      }) || [];

    const productData: Partial<FormValues> = {
      name: product.name,
      description: product.description || "",
      status: "active", // This would come from your actual data
      channels: ["online"], // This would come from your actual data
      type: "", // This would come from your actual data
      brand: "", // This would come from your actual data
      price: price,
      comparePrice: "",
      hasVariants: product.hasVariants || false,
      variants: variants,
    };

    return {
      product: {
        ...productData,
        imageUrl: product.imageUrl,
      },
      error: null,
    };
  } catch (error) {
    console.error("Error fetching product:", error);
    return {
      product: null,
      error: "Failed to fetch product",
    };
  }
}
