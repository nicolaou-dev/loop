import { Metadata } from "next";
import Link from "next/link";
import { createServerApiClients } from "@/lib/api-clients";
import { cookies } from "next/headers";
import { ShopCard } from "@/components/shop-card";
import { Comfortaa } from "next/font/google";
import { Shop } from "@buf/loopmart_loopmart.bufbuild_es/shop/v1/shop_pb";
import { Product } from "@buf/loopmart_loopmart.bufbuild_es/product/v1/product_pb";
import { UserRound } from "lucide-react";

const comfortaa = Comfortaa({
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Loop - Discover Amazing Shops",
  description: "Browse and shop from amazing stores on Loop",
};

async function getShops(): Promise<Shop[]> {
  console.log("Fetching shops...");
  try {
    const { shopClient } = createServerApiClients();
    const response = await shopClient.list({});
    return response.shops;
  } catch (error) {
    console.error("Error fetching shops:", error);
    return [];
  }
}

async function getShopProducts(
  shopId: string,
  cookieHeader: string,
): Promise<Product[]> {
  try {
    const { productClient } = createServerApiClients(cookieHeader);
    const products = await productClient.list({
      shopId: shopId,
      pageSize: 10,
      pageToken: "",
    });
    return products.products;
  } catch (error) {
    console.error(`Error fetching products for shop ${shopId}:`, error);
    return [];
  }
}

export default async function ShopDiscoveryPage() {
  const shops = await getShops();
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const shopsWithProducts = await Promise.all(
    shops.map(async (shop) => ({
      shop,
      products: await getShopProducts(shop.id, cookieHeader),
    })),
  );

  return (
    <div className="min-h-screen bg-white px-6">
      <header
        className="sticky top-0 z-50 backdrop-blur-lg"
        style={{
          background:
            "linear-gradient(to bottom, rgba(255,255,255,1) 0%, rgba(255,255,255,0.8) 30%, rgba(255,255,255,0.5) 60%, rgba(255,255,255,0.2) 85%, rgba(255,255,255,0) 100%)",
        }}
      >
        <div className="container mx-auto pb-4 pt-6 flex items-center justify-between">
          <Link
            href="/"
            className={`text-3xl font-bold text-blue-800 tracking-[-0.08em] ${comfortaa.className}`}
          >
            l<span className="tracking-[-0.22em] ml-0.5 mr-[0.13em]">oo</span>p
          </Link>

          <Link href="/profile" className="shrink-0">
            <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors">
              <UserRound className="h-5 w-5 text-gray-500" />
            </div>
          </Link>
        </div>
      </header>

      <main>
        <div className="space-y-12 container mx-auto py-4">
          {shopsWithProducts.length > 0 ? (
            shopsWithProducts.map(({ shop, products }) => (
              <ShopCard key={shop.id} shop={shop} products={products} />
            ))
          ) : (
            <div className="text-center py-12">
              <p className="text-muted-foreground mb-4">
                No shops available at the moment.
              </p>
              <p className="text-sm text-muted-foreground">
                Check back later or contact support.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
