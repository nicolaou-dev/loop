import { Metadata } from "next";
import { createServerApiClients } from "@/lib/api-clients";
import { cookies } from "next/headers";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import { formatEuroPrice } from "@/lib/price-utils";

interface OrderDetailsPageProps {
  params: Promise<{
    "order-id": string;
  }>;
}

export async function generateMetadata({
  params,
}: OrderDetailsPageProps): Promise<Metadata> {
  const { "order-id": orderId } = await params;

  return {
    title: `Order ${orderId.slice(0, 8)} - LoopMart`,
    description: `Order details for your purchase`,
  };
}

export default async function OrderDetailsPage({
  params,
}: OrderDetailsPageProps) {
  const { "order-id": orderId } = await params;
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  let order = null;
  let error = null;

  try {
    const { orderClient } = createServerApiClients(cookieHeader);
    const orderResponse = await orderClient.getOrder({
      id: orderId,
    });

    order = orderResponse.order;
  } catch (err) {
    console.error("Failed to fetch order:", err);
    error = "Could not load order details";
  }

  if (error || !order) {
    return notFound();
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <header>
        <Link
          href={`/s/${order.shopSlug}`}
          className="flex items-center gap-2 mb-6"
        >
          <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
            <span className="text-gray-700 font-bold text-xs">
              {order.shopName.charAt(0).toUpperCase()}
            </span>
          </div>
          <div>
            <p className="text-xs font-medium text-gray-800 capitalize">
              {order.shopName}
            </p>
            <p className="text-xs text-muted-foreground">
              {order.items.length} item
              {order.items.length > 1 ? "s" : ""} • Ordered{" "}
              {formatDate(order.createdAt)} • <span>#{order.id.slice(-8)}</span>
            </p>
          </div>
        </Link>
      </header>

      <main className="container mx-auto">
        <div className="space-y-6">
          {order.items.map((item, index) => {
            const unitPrice = formatEuroPrice(item.unitPrice);

            return (
              <div key={index} className="flex items-center gap-4">
                <div className="w-14 h-14 shadow bg-muted rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden">
                  <img
                    src={getCloudinaryUrl(
                      item.imageUrl,
                      "c_fit,w_500,h_500,q_auto,f_auto",
                    )}
                    alt={item.productName}
                    className="w-full h-full object-contain"
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-sm text-wrap w-4/5">
                    {item.productName}
                  </h3>
                  <p className="text-muted-foreground text-xs">
                    {unitPrice} x {item.quantity}
                  </p>
                </div>
              </div>
            );
          })}

          <div className="mb-4 space-y-2 text-sm">
            <div className="flex justify-between text-muted-foreground text-xs">
              <span>Subtotal</span>
              <span>{formatEuroPrice(order.subtotal)}</span>
            </div>

            <div className="flex justify-between font-semibold">
              <span>Total</span>
              <span>{formatEuroPrice(order.total)}</span>
            </div>
          </div>

          <Button
            asChild
            variant="secondary"
            className="w-full text-sm font-medium"
          >
            <Link href={`/s/${order.shopSlug}`}>
              Visit {order.shopName || order.shopSlug}
            </Link>
          </Button>

          <div className="text-sm">
            <p className="font-medium mb-2 flex items-center gap-2">Email</p>
            <p>{order.customer?.email}</p>
          </div>
          {/* Shipping Address */}
          {order.customer?.shippingAddress && (
            <div className="text-sm">
              <p className="font-medium mb-2 flex items-center gap-2">
                Shipping Address
              </p>
              <div>
                <p>{order.customer.name}</p>
                <p>{order.customer.shippingAddress.line1}</p>
                {order.customer.shippingAddress.line2 && (
                  <p>{order.customer.shippingAddress.line2}</p>
                )}
                <p>
                  {order.customer.shippingAddress.city}{" "}
                  {order.customer.shippingAddress.postalCode}
                </p>
                <p>{order.customer.shippingAddress.country}</p>
              </div>
            </div>
          )}
          {/* Payment Information */}
          {order.paymentInfo && (
            <div className="text-sm">
              <p className="font-medium mb-2 flex items-center gap-2">
                Payment
              </p>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium capitalize">
                  {order.paymentInfo.cardBrand}
                </span>
                <span>•••• {order.paymentInfo.cardLast4}</span>
                <span className="text-muted-foreground">
                  {order.paymentInfo.cardExpMonth.toString().padStart(2, '0')}/{order.paymentInfo.cardExpYear.toString().slice(-2)}
                </span>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
