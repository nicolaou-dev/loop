import { PageContextServer } from "vike/types";

import { TableProduct } from "@/components/products-table";
import { makeProductClient } from "@/api/products";
import { getShopBySlug } from "@/api/shops";
import { formatCentsAsEuros } from "@/lib/price-utils";

export { data };
export type Data = Awaited<ReturnType<typeof data>>;

async function data(pageContext: PageContextServer) {
  const pageSize = Number(pageContext.urlParsed.search.pageSize || "10");
  const pageToken = String(pageContext.urlParsed.search.pageToken || "");
  const shopSlug = pageContext.routeParams?.['shop-slug'];

  // First get the shop by slug to get the shop ID
  const shop = await getShopBySlug(shopSlug!, pageContext.headers?.cookie);
  if (!shop) {
    return {
      products: [],
      pageSize,
      pageToken,
      nextPageToken: "",
      hasNextPage: false,
      error: "Shop not found",
    };
  }

  const client = makeProductClient(pageContext.headers?.cookie, shopSlug);
  try {
    // Fetch products from the service with pagination
    const response = await client.list({
      shopId: shop.id,
      pageSize,
      pageToken,
    });
    console.log("Fetched products:", response);

    // Transform products to match the TableProduct type
    const transformedProducts: TableProduct[] = response.products.map((product) => {
      // For products with price field, use it directly
      // For products with variants, use the first variant's price or show "Varies"
      let price = "";
      if (product.price) {
        // Product has direct price in cents
        price = formatCentsAsEuros(product.price);
      } else if (product.hasVariants && product.variants && product.variants.length > 0) {
        if (product.variants.length === 1) {
          // Single variant - show its price
          const variant = product.variants[0];
          if (variant.price) {
            price = formatCentsAsEuros(variant.price);
          }
        } else {
          // Multiple variants - show "Varies" or price range
          price = "Varies";
        }
      } else {
        // Products without price or variants
        price = "N/A";
      }

      return {
        id: product.id,
        shopId: product.shopId,
        name: product.name,
        description: product.description,
        price: price,
        imageUrl: product.imageUrl || "https://picsum.photos/200", // Fallback image
        status: Math.random() > 0.5 ? "active" : "draft", // Mocked status (not in product schema)
        type: ["Electronics", "Accessory"][Math.floor(Math.random() * 2)], // Mocked type
        brand: ["Acme", "Globex", "Initech", "Umbrella Corp", "Stark Industries"][Math.floor(Math.random() * 5)], // Mocked brand
        hasVariants: product.hasVariants || false,
        variants: product.variants || [],
      };
    });

    return {
      products: transformedProducts,
      pageSize,
      pageToken,
      nextPageToken: response.nextPageToken,
      hasNextPage: !!response.nextPageToken,
    };
  } catch (error) {
    console.error("Error fetching products:", error);
    return {
      products: [],
      pageSize,
      pageToken,
      nextPageToken: "",
      hasNextPage: false,
      error: "Failed to fetch products",
    };
  }
}
