"use client";

import { useState, useEffect } from "react";
import { usePageContext } from "vike-react/usePageContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { CreditCard, Clock, CheckCircle } from "lucide-react";
import { getShopBySlug } from "@/api/shops";
import { createComponentSession } from "@/api/connect-account";
import { Shop } from "@buf/loopmart_loopmart.bufbuild_es/shop/v1/shop_pb";

// Import React Stripe Connect components
import { loadConnectAndInitialize } from "@stripe/connect-js/pure";
import { ConnectComponentsProvider, ConnectPayouts } from "@stripe/react-connect-js";

export default function PayoutsPage() {
  const [stripeConnectInstance, setStripeConnectInstance] = useState(null);
  const [shop, setShop] = useState<Shop | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pageContext = usePageContext();
  const shopSlug = pageContext.routeParams?.['shop-slug'];

  useEffect(() => {
    const initializeStripe = async () => {
      if (!shopSlug) return;

      try {
        const shopData = await getShopBySlug(shopSlug);
        if (!shopData?.connectAccountId) {
          setError("No payment account found");
          setLoading(false);
          return;
        }
        setShop(shopData);

        // Create component session
        const clientSecret = await createComponentSession(shopData.connectAccountId, ["payouts"], undefined, shopSlug);

        // Initialize Stripe Connect (client-side only)
        if (typeof window !== 'undefined') {
          const stripeConnectInstance = await loadConnectAndInitialize({
            publishableKey: import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY,
            fetchClientSecret: async () => {
              return clientSecret;
            },
          });
          setStripeConnectInstance(stripeConnectInstance);
        }

        setLoading(false);
      } catch (error) {
        console.error('Failed to initialize Stripe Connect:', error);
        setError('Failed to load payouts');
        setLoading(false);
      }
    };

    initializeStripe();
  }, [shopSlug]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Payouts</h1>
        <p className="text-muted-foreground">
          View your payout history and track money transfers to your bank account
        </p>
      </div>

      <Separator />

      {/* Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Payout Schedule</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Daily</div>
            <p className="text-xs text-muted-foreground">
              Funds are typically paid out daily
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Processing Time</CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">1-2 days</div>
            <p className="text-xs text-muted-foreground">
              Standard transfer time to bank
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Status</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Active</div>
            <p className="text-xs text-muted-foreground">
              Payouts are enabled
            </p>
          </CardContent>
        </Card>
      </div>

      {/* About Payouts */}
      <Card>
        <CardHeader>
          <CardTitle>How Payouts Work</CardTitle>
          <CardDescription>
            Understanding your payout schedule and processing times
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
            <div>
              <h4 className="font-semibold mb-2">Automatic Payouts</h4>
              <p className="text-muted-foreground mb-3">
                Your account is set to receive automatic daily payouts. Funds from successful payments are transferred to your bank account automatically.
              </p>
              <div className="space-y-1">
                <Badge variant="outline">Daily Schedule</Badge>
                <Badge variant="outline">Automatic Transfer</Badge>
              </div>
            </div>
            <div>
              <h4 className="font-semibold mb-2">Processing Timeline</h4>
              <div className="space-y-2 text-muted-foreground">
                <div className="flex justify-between">
                  <span>Payment received</span>
                  <span>Day 0</span>
                </div>
                <div className="flex justify-between">
                  <span>Available for payout</span>
                  <span>Day 2</span>
                </div>
                <div className="flex justify-between">
                  <span>Transferred to bank</span>
                  <span>Day 2-4</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payouts Component */}
      <Card>
        <CardHeader>
          <CardTitle>Payout History</CardTitle>
          <CardDescription>
            View all payouts to your connected bank account
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="min-h-[500px] flex items-center justify-center">
              <p className="text-muted-foreground">Loading payouts...</p>
            </div>
          ) : error ? (
            <div className="min-h-[500px] flex items-center justify-center">
              <p className="text-red-600">{error}</p>
            </div>
          ) : stripeConnectInstance ? (
            <ConnectComponentsProvider connectInstance={stripeConnectInstance}>
              <ConnectPayouts />
            </ConnectComponentsProvider>
          ) : (
            <div className="min-h-[500px] flex items-center justify-center">
              <p className="text-muted-foreground">Initializing...</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}