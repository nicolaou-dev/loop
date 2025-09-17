import { Metadata } from "next";
import { createServerApiClients } from "@/lib/api-clients";
import { notFound } from "next/navigation";
import Link from "next/link";
import { cookies } from "next/headers";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import { getShopBySlug } from "@/lib/shop-actions";
import { Filter, Search } from "lucide-react";
import { formatEuroPrice } from "@/lib/price-utils";

interface ShopPageProps {
  params: Promise<{
    "shop-slug": string;
  }>;
}

export async function generateMetadata({
  params,
}: ShopPageProps): Promise<Metadata> {
  const { "shop-slug": shopSlug } = await params;
  const shop = await getShopBySlug(shopSlug);

  if (!shop) {
    return {
      title: "Shop Not Found - LoopMart",
      description: "The requested shop could not be found",
    };
  }

  return {
    title: `${shop.name} - LoopMart`,
    description: `Shop ${shop.name} on LoopMart`,
  };
}

export default async function ShopPage({ params }: ShopPageProps) {
  const { "shop-slug": shopSlug } = await params;
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  try {
    // First, get the shop data to obtain the shop ID
    const shop = await getShopBySlug(shopSlug);
    if (!shop) {
      notFound();
    }

    const { productClient, shopClient } = createServerApiClients(cookieHeader);

    // Fetch products server-side using shop ID
    const products = await productClient.list({
      shopId: shop.id,
      pageSize: 20,
      pageToken: "",
    });

    // Get total product count
    const productCount = await shopClient.getProductCount({
      shopId: shop.id,
    });

    return (
      <div className="min-h-screen bg-background p-6">
        <header className="flex items-center justify-between mb-6">
          <Link href={`/s/${shopSlug}`} className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <span className="text-gray-700 font-bold text-xs">
                {shop.name.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="text-xs font-medium text-gray-800 capitalize">
              <p className="font-semibold mb-0.5">{shop.name}</p>
              <p>{shop.phone}</p>
            </div>
          </Link>
        </header>

        <div className="flex items-center gap-3 px-1 mb-2">
          <p className="text-sm font-semibold">All</p>
          <p className="text-sm text-muted-foreground font-medium">
            Dry Dog Food
          </p>
        </div>
        <div className="flex items-center justify-between mb-4 px-1">
          <span className="text-sm text-muted-foreground">
            {productCount.count}{" "}
            {productCount.count === 1 ? "product" : "products"}
          </span>
          <div className="flex items-center gap-3">
            <Search className="h-5 w-5 text-black" />
            <div className="inline-flex items-center justify-center bg-black p-1.5 rounded-full">
              <Filter className="h-3 w-3 text-white" />
            </div>
          </div>
        </div>
        <main className="container mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {products.products.map((product) => {
              return (
                <div
                  key={product.id}
                  className="overflow-hidden hover:shadow-md transition-shadow"
                >
                  <Link
                    href={`/s/${shopSlug}/products/${product.slug}`}
                    className="aspect-square bg-muted flex items-center justify-center cursor-pointer rounded-lg mb-2"
                  >
                  <img
                    src={getCloudinaryUrl(
                      product.imageUrl,
                      "c_fit,w_500,h_500,q_auto,f_auto",
                    )}
                    alt={product.name}
                    className="w-full h-full object-contain"
                  />
                </Link>
                <div className="px-1">
                  <Link href={`/s/${shopSlug}/products/${product.slug}`}>
                    <h3 className="font-medium text-xs line-clamp-2 hover:text-primary cursor-pointer mb-0.5">
                      {product.name}
                    </h3>
                  </Link>
                  <p className="font-semibold text-xs text-primary">
                    {(() => {
                      if (product.variants && product.variants.length > 0) {
                        const lowestPrice = Math.min(...product.variants.map(v => Number(v.price) || 0));
                        if (product.hasVariants && product.variants.length > 1) {
                          return `From ${formatEuroPrice(lowestPrice)}`;
                        }
                        return formatEuroPrice(lowestPrice);
                      }
                      return formatEuroPrice(0);
                    })()}
                  </p>
                </div>
                </div>
              );
            })}
          </div>

          {/* Empty state */}
          {products.products.length === 0 && (
            <div className="text-center py-12">
              <p className="text-muted-foreground">
                No products found in this shop.
              </p>
            </div>
          )}
        </main>
      </div>
    );
  } catch (error) {
    console.error("Failed to load shop:", error);
    notFound();
  }
}
