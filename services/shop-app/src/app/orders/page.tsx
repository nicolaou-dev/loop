import { Package, AlertCircle } from "lucide-react";
import { createServerApiClients } from "@/lib/api-clients";
import { Button } from "@/components/ui/button";
import { StackedImages } from "@/components/ui/stacked-images";
import Link from "next/link";
import { Order } from "@buf/loopmart_loopmart.bufbuild_es/order/v1/order_pb";
import { OrdersPagination } from "./orders-pagination";
import { getUserSession } from "@/lib/session";
import { cookies } from "next/headers";
import { formatEuroPrice } from "@/lib/price-utils";

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
};

interface OrdersPageProps {
  searchParams: Promise<{ page?: string }>;
}

export default async function OrdersPage({ searchParams }: OrdersPageProps) {
  const { page: pageParam } = await searchParams;
  const page = parseInt(pageParam || "1", 10);
  const pageSize = 10;

  const userSession = await getUserSession();
  const isLoggedIn =
    !!userSession?.user?.email && !userSession?.user?.isAnonymous;

  let orders: Order[] = [];
  let totalCount = 0;
  let error: string | null = null;

  if (isLoggedIn) {
    try {
      const cookieStore = await cookies();
      const cookieHeader = cookieStore.toString();
      const { orderClient } = createServerApiClients(cookieHeader);

      const response = await orderClient.listUserOrders({
        page: page,
        pageSize: pageSize,
      });

      orders = response.orders || [];
      totalCount = response.totalCount || 0;
    } catch (err) {
      console.error("Failed to fetch orders:", err);
      error = "Failed to load your orders. Please try again.";
    }
  }

  const totalPages = Math.ceil(totalCount / pageSize);

  return (
    <div className="bg-background p-6 pt-8">
      {/* Header */}
      <header>
        <div className="container mx-auto">
          <h1 className="font-semibold text-center">Orders</h1>
        </div>
      </header>
      <main className="container mx-auto">
        <div className="max-w-4xl mx-auto">
          {!isLoggedIn ? (
            /* Authentication Required State */
            <div className="py-16 w-5/6 mx-auto">
              <h2 className="font-medium mb-2">
                Here you can track all your orders
              </h2>
              <p className="text-gray-600 text-sm mb-8 leading-relaxed max-w-md">
                Sign in to connect your account and loopmart will automatically
                keep track of all your orders.
              </p>
              <Button asChild className="bg-blue-700 hover:bg-blue-800 w-full">
                <Link href="/signin">Sign In</Link>
              </Button>
            </div>
          ) : error ? (
            /* Other Error State */
            <div className="text-center py-12">
              <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertCircle className="h-8 w-8 text-red-600" />
              </div>
              <h2 className="text-2xl font-semibold mb-2">
                Error Loading Orders
              </h2>
              <p className="text-muted-foreground mb-6">{error}</p>
              <div className="flex gap-4 justify-center">
                <Button asChild variant="outline">
                  <Link href="/">Go Home</Link>
                </Button>
                <Button asChild>
                  <Link href="/orders">Try Again</Link>
                </Button>
              </div>
            </div>
          ) : orders.length === 0 ? (
            /* Empty State */
            <div className="text-center py-12">
              <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                <Package className="h-8 w-8 text-muted-foreground" />
              </div>
              <h2 className="text-2xl font-semibold mb-2">No Orders Yet</h2>
              <p className="text-muted-foreground mb-6">
                You haven&apos;t placed any orders yet. Start shopping to see
                your orders here.
              </p>
              <Button asChild>
                <Link href="/">Start Shopping</Link>
              </Button>
            </div>
          ) : (
            /* Orders List */
            <div className="space-y-6 py-6">
              {orders.map((order) => {
                return (
                  <Link
                    key={order.id}
                    href={`/orders/${order.id}`}
                    className="block hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center space-x-4">
                      <StackedImages 
                        images={order.items.map(item => ({
                          url: item.imageUrl,
                          alt: item.productName
                        }))}
                        maxImages={3}
                        size={40}
                      />

                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm">
                          Ordered {formatDate(order.createdAt)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {order.shopName} • {order.items.length} item
                          {order.items.length > 1 ? "s" : ""} •{" "}
                          {formatEuroPrice(order.total)}
                        </p>
                      </div>
                    </div>
                  </Link>
                );
              })}

              {/* Pagination */}
              {totalPages > 1 && (
                <OrdersPagination currentPage={page} totalPages={totalPages} />
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
