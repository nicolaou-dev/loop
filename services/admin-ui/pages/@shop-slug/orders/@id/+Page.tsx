"use client";

import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { Data } from "./+data";
import { useData } from "vike-react/useData";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { ArrowLeftIcon } from "lucide-react";
import { navigate } from "vike/client/router";
import { makeOrderClient } from "@/api/orders";
import { OrderStatus, RefundReason } from "@buf/loopmart_loopmart.bufbuild_es/order/v1/order_pb";
import { usePageContext } from "vike-react/usePageContext";
import { useState } from "react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatCentsAsEuros, parseEuroStringToCents } from "@/lib/price-utils";

const formatMoney = (cents: bigint | number | undefined) => {
  if (!cents) return "€0.00";
  return formatCentsAsEuros(cents);
};

const formatDate = (dateString: string) => {
  if (!dateString) return "";
  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getStatusColor = (status: number) => {
  switch (status) {
    case 1: // UNFULFILLED
      return "border-yellow-100 bg-yellow-100 text-yellow-800";
    case 2: // FULFILLED
      return "border-green-100 bg-green-100 text-green-800";
    case 3: // CANCELLED
      return "border-red-100 bg-red-100 text-red-800";
    case 4: // REFUNDED
      return "border-purple-100 bg-purple-100 text-purple-800";
    default:
      return "border-gray-100 bg-gray-100 text-gray-800";
  }
};

const getStatusText = (status: number) => {
  switch (status) {
    case 1:
      return "Unfulfilled";
    case 2:
      return "Fulfilled";
    case 3:
      return "Cancelled";
    case 4:
      return "Refunded";
    default:
      return "Unknown";
  }
};

export default function Page() {
  const isMobile = useIsMobile();
  const data = useData<Data>();
  const { order, error } = data;
  const [isUpdating, setIsUpdating] = useState(false);
  const [isRefunding, setIsRefunding] = useState(false);
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState<RefundReason>(RefundReason.UNSPECIFIED);
  const pageContext = usePageContext();
  const shopSlug = pageContext.routeParams?.['shop-slug'] || 'admin';
  console.log("Order data:", data);

  const handleFulfillOrder = async () => {
    if (!order) return;

    setIsUpdating(true);
    try {
      const client = makeOrderClient(undefined, shopSlug);
      console.log("Client methods:", Object.getOwnPropertyNames(client));
      console.log("updateOrderStatus exists:", typeof client.updateOrderStatus, client.updateOrderStatus);
      await client.updateOrderStatus({
        id: order.id,
        status: OrderStatus.FULFILLED,
      });
      // Refresh the page to show updated status
      window.location.reload();
    } catch (error) {
      console.error("Failed to fulfill order:", error);
      alert("Failed to fulfill order. Please try again.");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleRefundOrder = async () => {
    if (!order) return;

    setIsRefunding(true);
    try {
      const client = makeOrderClient(undefined, shopSlug);
      
      // Prepare refund request
      const refundRequest: any = {
        id: order.id,
      };

      // Add amount if partial refund
      if (refundAmount && refundAmount !== "") {
        const amountCents = parseEuroStringToCents(refundAmount);
        refundRequest.amount = BigInt(amountCents);
      }

      // Add reason if provided
      if (refundReason !== RefundReason.UNSPECIFIED) {
        refundRequest.reason = refundReason;
      }

      await client.refundOrder(refundRequest);
      
      // Refresh the page to show updated status
      window.location.reload();
    } catch (error) {
      console.error("Failed to refund order:", error);
      alert("Failed to refund order. Please try again.");
    } finally {
      setIsRefunding(false);
    }
  };

  const orderTotal = order ? Number(order.total || 0) / 100 : 0;

  if (error) {
    return <div className="p-4 border rounded bg-red-50 text-red-600 m-4">{error}</div>;
  }

  if (!order) {
    return <div className="p-4 border rounded bg-gray-50 text-gray-600 m-4">Order not found</div>;
  }

  return (
    <>
      <div className={cn(isMobile ? "flex-col" : "flex-row", "flex gap-8 h-full p-2")}>
        {/* Left Column */}
        <div className="flex-1 space-y-6">
          {/* Header with back button, title and status */}
          <div className={cn(isMobile ? "flex flex-col space-y-4" : "flex items-center justify-between")}>
            <div className={cn("flex items-center", isMobile ? "space-x-2 flex-wrap" : "space-x-3")}>
              <Button variant="ghost" size="sm" onClick={() => navigate(`/${shopSlug}/orders`)} className="mr-2">
                <ArrowLeftIcon className="h-4 w-4" />
              </Button>
              <div>
                <div className="flex items-center space-x-2">
                  <h1 className="text-2xl font-semibold uppercase">#{order.id.slice(-8)}</h1>
                  <Badge variant="outline" className="px-2 bg-green-400 text-green-800 border-green-400">
                    Paid
                  </Badge>
                  <Badge variant="outline" className={cn("px-2 capitalize", getStatusColor(order.status))}>
                    {getStatusText(order.status)}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">{formatDate(order.createdAt)}</p>
              </div>
            </div>
            <div className={cn(isMobile ? "flex flex-wrap gap-2" : "flex items-center space-x-2")}>
              {order.status !== 4 && order.status !== 3 && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button size="sm" variant="secondary" disabled={isRefunding}>
                      {isRefunding ? "Processing..." : "Refund"}
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Refund Order</AlertDialogTitle>
                      <AlertDialogDescription>
                        Process a refund for order #{order.id.slice(-8)}. Leave amount empty for full refund.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <div className="space-y-4 my-4">
                      <div>
                        <Label htmlFor="refund-amount">Refund Amount (optional)</Label>
                        <Input
                          id="refund-amount"
                          type="number"
                          step="0.01"
                          max={orderTotal}
                          placeholder={`Full refund: €${orderTotal.toFixed(2)}`}
                          value={refundAmount}
                          onChange={(e) => setRefundAmount(e.target.value)}
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          Leave empty for full refund of €{orderTotal.toFixed(2)}
                        </p>
                      </div>
                      <div>
                        <Label htmlFor="refund-reason">Reason (optional)</Label>
                        <select
                          id="refund-reason"
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                          value={refundReason}
                          onChange={(e) => setRefundReason(parseInt(e.target.value) as RefundReason)}
                        >
                          <option value={RefundReason.UNSPECIFIED}>Select a reason...</option>
                          <option value={RefundReason.REQUESTED_BY_CUSTOMER}>Customer Request</option>
                          <option value={RefundReason.DUPLICATE}>Duplicate Charge</option>
                          <option value={RefundReason.FRAUDULENT}>Fraudulent Transaction</option>
                        </select>
                      </div>
                    </div>
                    <AlertDialogFooter>
                      <AlertDialogCancel onClick={() => {
                        setRefundAmount("");
                        setRefundReason(RefundReason.UNSPECIFIED);
                      }}>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={handleRefundOrder} disabled={isRefunding}>
                        {isRefunding ? "Processing..." : "Process Refund"}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </div>
          </div>

          <Separator className="my-4" />
          <div>
            <h2 className="scroll-m-20 font-semibold">Delivery Method</h2>
            <p className="text-sm text-muted-foreground">Economy</p>
          </div>

          <Separator className="my-4" />
          {/* Items Section */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="scroll-m-20 font-semibold">Items</h2>
              {order.status === 1 && (
                <Button
                  onClick={handleFulfillOrder}
                  disabled={isUpdating}
                  size="sm"
                  className="bg-green-700 hover:bg-green-800"
                >
                  {isUpdating ? "Fulfilling..." : "Fulfill Items"}
                </Button>
              )}
            </div>
            <div className="space-y-4">
              {order.items.map((item, index) => (
                <div key={index} className="flex items-center py-3 border-b border-gray-100 last:border-b-0">
                  {/* Product Image */}
                  <div className="w-12 h-12 rounded-md bg-gray-200 flex-shrink-0 mr-3"></div>

                  <div className="flex-1 flex items-center justify-between">
                    <div>
                      <a className="font-medium text-blue-800" href={`/${shopSlug}/products/${item.productId}`}>
                        {item.productName}
                      </a>
                    </div>
                    <div className="flex items-center gap-4">
                      <p className="text-muted-foreground mr-6">
                        {formatMoney(item.unitPrice)} × {item.quantity}
                      </p>
                      <p className="font-medium">{formatMoney(item.totalPrice)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Separator className="my-4" />
          {/* Order Total Section */}
          <div className="space-y-2">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatMoney(order.subtotal)}</span>
            </div>
            <div className="flex justify-between font-semibold text-lg">
              <span>Total</span>
              <span>{formatMoney(order.total)}</span>
            </div>
          </div>
        </div>

        {!isMobile && <Separator orientation="vertical" />}

        {/* Right Column */}
        <div className={cn(isMobile ? "w-full" : "w-80", "flex flex-col justify-between")}>
          <div className="space-y-6 mb-6">
            {/* Notes Section */}
            <div>
              <h2 className="scroll-m-20 font-semibold mb-6">Notes</h2>
              <p className="text-sm text-muted-foreground">No notes added</p>
            </div>

            {/* Customer Information Section */}
            <div>
              <h2 className="scroll-m-20 font-semibold mb-6">Customer Information</h2>
              <div className="space-y-4">
                <div>
                  <p className="text-sm">{order.customer?.name}</p>
                  <p className="text-sm text-muted-foreground">{order.customer?.email}</p>
                </div>
                {order.customer?.shippingAddress && (
                  <div>
                    <p className="font-medium text-sm mb-2">Shipping Address</p>
                    <div className="text-sm text-muted-foreground">
                      {order.customer.shippingAddress.line1 && <p>{order.customer.shippingAddress.line1}</p>}
                      {order.customer.shippingAddress.line2 && <p>{order.customer.shippingAddress.line2}</p>}
                      <p>
                        {order.customer.shippingAddress.city}
                        {order.customer.shippingAddress.postalCode && ` ${order.customer.shippingAddress.postalCode}`}
                      </p>
                      {order.customer.shippingAddress.country && <p>{order.customer.shippingAddress.country}</p>}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
