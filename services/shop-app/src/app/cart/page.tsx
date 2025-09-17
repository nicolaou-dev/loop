import { Metadata } from "next";
import { createServerApiClients } from "@/lib/api-clients";
import { cookies } from "next/headers";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import { CartItemCard } from "@/components/cart-item-card";
import { CheckoutButton } from "@/components/checkout-button";
import { getUserSession } from "@/lib/session";
import { formatEuroPrice } from "@/lib/price-utils";

export const metadata: Metadata = {
  title: "Cart",
  description: "Review your carts from all shops",
};

export default async function CartPage() {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const userSession = await getUserSession();
  const isAuthenticated =
    !!userSession?.user?.email && !userSession?.user?.isAnonymous;

  try {
    const { cartClient } = createServerApiClients(cookieHeader);
    const cartsResponse = await cartClient.listCarts({});
    const carts = cartsResponse.carts || [];

    // Filter out empty carts
    const nonEmptyCarts = carts.filter(
      (cart) => cart.items && cart.items.length > 0,
    );

    return (
      <div className="min-h-screen bg-white p-6 pt-8 pb-20">
        <header>
          <h1 className="font-semibold text-center">Shopping Cart</h1>
        </header>

        <main className="container mx-auto">
          {nonEmptyCarts.length > 0 ? (
            <div>
              {nonEmptyCarts.map((cart) => (
                <div key={cart.id} className="py-8">
                  {/* Shop Branding - matching home page design */}
                  <Link
                    href={`/s/${cart.shopSlug}`}
                    className="flex items-center gap-1"
                  >
                    <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <span className="text-gray-700 font-bold text-xs">
                        {cart.shopSlug.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-xs font-medium text-gray-800 capitalize">
                        {cart.shopName}
                      </h3>
                    </div>
                  </Link>

                  <div className="space-y-8 py-8">
                    {cart.items
                      .slice()
                      .sort((a, b) =>
                        a.productName.localeCompare(b.productName),
                      )
                      .map((item) => (
                        <CartItemCard
                          key={item.productId}
                          item={item}
                          shopId={cart.shopId}
                          shopSlug={cart.shopSlug}
                        />
                      ))}
                  </div>

                  <div className="flex text-sm font-medium justify-between items-center mb-2 px-1">
                    <span>Subtotal:</span>
                    <span>{formatEuroPrice(cart.subtotal || 0)}</span>
                  </div>

                  <div className="space-y-3">
                    {isAuthenticated ? (
                      <>
                        <CheckoutButton shopId={cart.shopId} cartId={cart.id} />
                        {/*<Button asChild variant="outline" className="w-full">
                          <Link href={`/checkout?shopId=${cart.shopId}`}>
                            <CreditCard className="w-4 h-4 mr-2" />
                            Standard Checkout
                          </Link>
                        </Button>
                        <p className="text-xs text-gray-500 text-center">
                          Quick checkout uses your saved payment methods
                        </p> */}
                      </>
                    ) : (
                      <CheckoutButton shopId={cart.shopId} cartId={cart.id} />
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* Empty Cart */
            <div className="max-w-4xl mx-auto">
              <div className="text-center py-12">
                <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                  <X className="h-8 w-8 text-muted-foreground" />
                </div>
                <h2 className="text-2xl font-semibold mb-2">
                  Your cart is empty
                </h2>
                <p className="text-muted-foreground mb-6">
                  Add some products from any shop to get started
                </p>
                <Button asChild>
                  <Link href="/">Browse Shops</Link>
                </Button>
              </div>
            </div>
          )}
        </main>
      </div>
    );
  } catch (error) {
    console.error("Failed to load carts:", error);

    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-2">Cart Unavailable</h1>
          <p className="text-muted-foreground mb-4">
            We couldn&apos;t load your carts right now.
          </p>
          <Button asChild>
            <Link href="/">Back to Home</Link>
          </Button>
        </div>
      </div>
    );
  }
}
