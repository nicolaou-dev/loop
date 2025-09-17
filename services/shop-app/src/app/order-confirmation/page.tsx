import { Metadata } from "next";
import { createServerApiClients } from "@/lib/api-clients";
import { fulfillCheckoutAction } from "@/lib/checkout-actions";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import { formatEuroPrice } from "@/lib/price-utils";

export const metadata: Metadata = {
  title: "Thank You for Your Order - LoopMart",
  description: "Your order has been successfully placed and confirmed",
};

interface OrderConfirmationPageProps {
  searchParams: Promise<{
    order_id?: string;
    checkout_id?: string;
  }>;
}
const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
};

export default async function OrderConfirmationPage({
  searchParams,
}: OrderConfirmationPageProps) {
  const params = await searchParams;
  const orderId = params.order_id;
  const checkoutId = params.checkout_id;

  let order = null;
  let error = null;

  // Handle checkout completion flow
  if (checkoutId && !orderId) {
    try {
      const fulfillResult = await fulfillCheckoutAction(checkoutId);
      if (fulfillResult.success) {
        // Redirect to the order confirmation page with order ID
        redirect(`/order-confirmation?order_id=${fulfillResult.orderId}`);
      } else {
        error = fulfillResult.error || "Failed to complete checkout";
      }
    } catch (err: any) {
      // Don't catch Next.js redirect errors
      if (err?.digest?.startsWith("NEXT_REDIRECT")) {
        throw err;
      }
      console.error("Failed to complete checkout:", err);
      error = "Failed to complete your order";
    }
  }

  // Handle direct order display
  if (orderId) {
    try {
      const cookieStore = await cookies();
      const cookieHeader = cookieStore.toString();

      const { orderClient } = createServerApiClients(cookieHeader);
      const orderResponse = await orderClient.getOrder({
        id: orderId,
      });

      order = orderResponse.order;
    } catch (err) {
      console.error("Failed to fetch order details:", err);
      error = "Could not load order details";
    }
  }


  if (!order) {
    return (
      <div className="min-h-screen bg-background p-6">
        <h1 className="text-2xl font-bold mb-4">Order Not Found</h1>
        {error ? (
          <p className="text-red-600">{error}</p>
        ) : (
          <p className="text-gray-600">
            We couldn't find your order. Please check your order ID or contact
            support.
          </p>
        )}
      </div>
    );
  }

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

      <div className="space-y-6">
        <div>
          <p className="font-medium">
            Thank you
            {order?.customer?.name
              ? ` ${order.customer.name.split(" ")[0]}`
              : ""}
            !
          </p>
          <p className="text-muted-foreground text-sm">
            Your payment was successful and your order has been confirmed.
          </p>
        </div>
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
                <h3 className="font-medium text-sm">{item.productName}</h3>
                {item.selectedOptions && item.selectedOptions.length > 0 && (
                  <p className="text-xs text-gray-500">
                    {item.selectedOptions.map((opt) => opt.value).join(" • ")}
                  </p>
                )}
                <p className="text-muted-foreground text-xs">
                  {unitPrice} x {item.quantity}
                </p>
              </div>
            </div>
          );
        })}
        <div className="space-y-2 text-sm">
          <div className="flex justify-between text-muted-foreground text-xs">
            <span>Subtotal</span>
            <span>{formatEuroPrice(order.subtotal)}</span>
          </div>

          <div className="flex justify-between font-semibold">
            <span>Total</span>
            <span>{formatEuroPrice(order.total)}</span>
          </div>
        </div>

        <div className="space-y-2">
          <Button asChild size="lg" className="w-full bg-blue-700">
            <Link href="/">Continue Shopping</Link>
          </Button>
        </div>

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
        {/* Error States */}
        {error && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 mb-8">
            <p className="text-yellow-800">{error}</p>
          </div>
        )}
      </div>

    </div>
  );
}
