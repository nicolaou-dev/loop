import React, { useState, useEffect } from "react";
import { usePageContext } from "vike-react/usePageContext";
import { getShopBySlug } from "@/api/shops";
import { createComponentSession } from "@/api/connect-account";
import { Shop } from "@buf/loopmart_loopmart.bufbuild_es/shop/v1/shop_pb";
import { loadConnectAndInitialize } from "@stripe/connect-js/pure";
import { ConnectComponentsProvider, ConnectAccountManagement } from "@stripe/react-connect-js";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AccountManagementPage() {
  const pageContext = usePageContext();
  const shopSlug = pageContext.routeParams?.["shop-slug"];
  const [shop, setShop] = useState<Shop | null>(null);
  const [stripeConnect, setStripeConnect] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function initializeStripeConnect() {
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
        const clientSecret = await createComponentSession(
          shopData.connectAccountId,
          ["account_management"],
          undefined,
          shopSlug,
        );

        // Initialize Stripe Connect (client-side only)
        if (typeof window !== 'undefined') {
          const stripeConnectInstance = await loadConnectAndInitialize({
            publishableKey: import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY,
            fetchClientSecret: async () => {
              return clientSecret;
            },
            appearance: {
              overlays: "dialog",
              variables: {
                colorPrimary: "#635BFF",
              },
            },
          });
          setStripeConnect(stripeConnectInstance);
        }
      } catch (err) {
        console.error("Failed to initialize Stripe Connect:", err);
        setError("Failed to load account management");
      } finally {
        setLoading(false);
      }
    }

    initializeStripeConnect();
  }, [shopSlug]);

  if (loading) {
    return (
      <div className="container p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p>Loading account management...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container p-6">
        <Card>
          <CardContent className="p-6">
            <p className="text-red-600 mb-4">{error}</p>
            <Button onClick={() => (window.location.href = `/${shopSlug}/finance`)}>Back to Finance Dashboard</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Account Management</h1>
          <p className="text-muted-foreground">Manage your business information and settings</p>
        </div>
        <Button variant="outline" onClick={() => (window.location.href = `/${shopSlug}/finance`)}>
          Back to Dashboard
        </Button>
      </div>

      {stripeConnect && (
        <Card>
          <CardHeader>
            <CardTitle>Business Information</CardTitle>
          </CardHeader>
          <CardContent>
            <ConnectComponentsProvider connectInstance={stripeConnect}>
              <ConnectAccountManagement />
            </ConnectComponentsProvider>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

