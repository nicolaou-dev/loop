import { Metadata } from "next";
import { createServerApiClients } from "@/lib/api-clients";
import { notFound } from "next/navigation";
import Link from "next/link";
import { cookies } from "next/headers";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import { ProductWithVariants } from "@/components/product-with-variants";

interface ProductPageProps {
  params: Promise<{
    "shop-slug": string;
    slug: string;
  }>;
  searchParams: Promise<{ variant?: string }>;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { "shop-slug": shopSlug, slug } = await params;
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  try {
    const { productClient, shopClient } = createServerApiClients(cookieHeader);
    
    // Get shop to get shop ID
    const shop = await shopClient.get({ slug: shopSlug });
    const product = await productClient.getBySlug({ shopId: shop.shop?.id || "", slug });
    return {
      title: `${product.product?.name} - ${shopSlug} - LoopMart`,
      description:
        product.product?.description || `${product.product?.name} on LoopMart`,
    };
  } catch {
    return {
      title: "Product Not Found - LoopMart",
      description: "Product not found",
    };
  }
}

export default async function ProductPage({ params, searchParams }: ProductPageProps) {
  const { "shop-slug": shopSlug, slug } = await params;
  const { variant: variantId } = await searchParams;
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  try {
    const { productClient, shopClient } = createServerApiClients(cookieHeader);

    // Get shop to get shop ID
    const shop = await shopClient.get({ slug: shopSlug });
    if (!shop.shop) {
      notFound();
    }

    // Get product by slug
    let selectedVariantId = variantId;
    console.log("Fetching product with slug:", slug);

    const response = await productClient.getBySlug({ 
      shopId: shop.shop.id, 
      slug 
    });
    const product = response.product;

    // If no variant specified in query params, use the first variant
    if (!selectedVariantId && product?.variants?.[0]) {
      selectedVariantId = product.variants[0].id;
    }

    if (!product) {
      notFound();
    }

    return (
      <div className="min-h-screen bg-background p-6">
        <header>
          <Link
            href={`/s/${shopSlug}`}
            className="flex items-center gap-1 pb-2"
          >
            <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <span className="text-gray-700 font-bold text-xs">
                {shopSlug.charAt(0).toUpperCase()}
              </span>
            </div>
            <div>
              <h3 className="text-xs font-medium text-gray-800 capitalize">
                {shopSlug}
              </h3>
            </div>
          </Link>
        </header>

        {/* Product Details */}
        <main className="container mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2">
            <div className="aspect-square bg-muted rounded-lg overflow-hidden mb-6">
              <img
                src={getCloudinaryUrl(
                  product.imageUrl,
                  "c_fit,w_500,h_500,q_auto,f_auto",
                )}
                alt={product.name}
                className="w-full h-full object-contain"
              />
            </div>

            <div>
              <h1 className="font-medium text-base mb-2">{product.name}</h1>

              {product.variants && product.variants.length > 0 ? (
                <ProductWithVariants
                  product={product}
                  variants={product.variants}
                  hasVariants={product.hasVariants || false}
                  selectedVariantId={selectedVariantId}
                  shopSlug={shopSlug}
                />
              ) : (
                <p className="text-muted-foreground">No variants available</p>
              )}

              {product.description && (
                <p className="text-muted-foreground text-sm mt-6">
                  {product.description}
                </p>
              )}
            </div>
          </div>
        </main>
      </div>
    );
  } catch (error) {
    console.error("Failed to load product:", error);
    notFound();
  }
}
