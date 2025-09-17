import React, { useState, useEffect } from "react";
import { usePageContext } from "vike-react/usePageContext";
import { getShopBySlug } from "@/api/shops";
import { createConnectAccountLink, getAccountStatus, createComponentSession } from "@/api/connect-account";
import { Shop } from "@buf/loopmart_loopmart.bufbuild_es/shop/v1/shop_pb";
import { loadConnectAndInitialize } from "@stripe/connect-js/pure";
import { ConnectComponentsProvider, ConnectNotificationBanner } from "@stripe/react-connect-js";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface AccountStatus {
  chargesEnabled: boolean;
  payoutsEnabled: boolean;
  currentlyDue: string[];
  eventuallyDue: string[];
  pastDue: string[];
  disabledReason: string;
}

export default function Page() {
  const pageContext = usePageContext();
  const shopSlug = pageContext.routeParams?.["shop-slug"];
  const [shop, setShop] = useState<Shop | null>(null);
  const [accountStatus, setAccountStatus] = useState<AccountStatus | null>(null);
  const [stripeConnect, setStripeConnect] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [accountLinkCreatePending, setAccountLinkCreatePending] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    async function fetchData() {
      if (!shopSlug) return;

      try {
        const shopData = await getShopBySlug(shopSlug);
        if (!shopData) {
          console.error("Shop not found for slug:", shopSlug);
          return;
        }
        setShop(shopData);

        console.log("Fetched shop data:", shopData);
        // Fetch account status if connect account exists
        if (shopData.connectAccountId) {
          try {
            const status = await getAccountStatus(shopData.connectAccountId, undefined, shopSlug);
            console.log("Fetched account status:", status);
            setAccountStatus(status);

            // Initialize Stripe Connect for notification banner
            const clientSecret = await createComponentSession(
              shopData.connectAccountId,
              ["notification_banner"],
              undefined,
              shopSlug,
            );

            // Only initialize on client side
            if (typeof window !== "undefined") {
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
          } catch (statusError) {
            console.error("Failed to fetch account status:", statusError);
          }
        }
      } catch (error) {
        console.error("Failed to fetch shop:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [shopSlug]);

  if (loading) return <div>Loading...</div>;

  const isAccountReady = accountStatus?.chargesEnabled && accountStatus?.payoutsEnabled;
  const hasOutstandingRequirements = accountStatus?.currentlyDue?.length > 0 || accountStatus?.pastDue?.length > 0;

  console.log("Shop data:", shop);
  console.log("Account status:", accountStatus);

  return (
    <div className="container">
      <div className="banner">
        <h2>Loopmart - {shop?.name}</h2>
      </div>

      {/* Stripe Notification Banner */}
      {stripeConnect && (
        <div className="mb-4">
          <ConnectComponentsProvider connectInstance={stripeConnect}>
            <ConnectNotificationBanner />
          </ConnectComponentsProvider>
        </div>
      )}

      <div className="content">
        {/* Account Status Header */}
        {accountStatus && (
          <div className="mb-6">
            <div className="flex items-center gap-3 mb-2">
              <h2 className="text-xl font-semibold">Payment Account Status</h2>
              {isAccountReady ? (
                <Badge className="bg-green-100 text-green-800">Ready</Badge>
              ) : (
                <Badge className="bg-yellow-100 text-yellow-800">Setup Required</Badge>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="flex items-center gap-2">
                <span className="text-sm">Charges:</span>
                <Badge variant={accountStatus.chargesEnabled ? "default" : "secondary"}>
                  {accountStatus.chargesEnabled ? "Enabled" : "Disabled"}
                </Badge>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm">Payouts:</span>
                <Badge variant={accountStatus.payoutsEnabled ? "default" : "secondary"}>
                  {accountStatus.payoutsEnabled ? "Enabled" : "Disabled"}
                </Badge>
              </div>
            </div>

            {hasOutstandingRequirements && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3 mb-4">
                <p className="text-sm font-medium text-yellow-800 mb-2">Action Required</p>
                {accountStatus.currentlyDue.length > 0 && (
                  <p className="text-sm text-yellow-700">Please complete: {accountStatus.currentlyDue.join(", ")}</p>
                )}
                {accountStatus.pastDue.length > 0 && (
                  <p className="text-sm text-red-700">Overdue: {accountStatus.pastDue.join(", ")}</p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Content based on account status */}
        {isAccountReady ? (
          <div>
            <h2>🎉 Payment Processing Ready!</h2>
            <p>Your account is fully set up and ready to accept payments.</p>
            <div className="mt-4">
              <Button onClick={() => (window.location.href = `/${shopSlug}/finance`)}>Go to Finance Dashboard</Button>
            </div>
          </div>
        ) : (
          <div>
            <h2>Complete Stripe onboarding to start accepting payments</h2>
            <p>
              Loopmart partners with Stripe to help you receive payments and keep your personal bank and details secure.
            </p>
            {!accountLinkCreatePending && shop?.connectAccountId && (
              <Button
                onClick={async () => {
                  setAccountLinkCreatePending(true);
                  setError(false);
                  try {
                    const returnUrl = `${window.location.origin}/${shopSlug}/return/${shop.connectAccountId}`;
                    const refreshUrl = `${window.location.origin}/${shopSlug}/refresh/${shop.connectAccountId}`;
                    const url = await createConnectAccountLink(
                      shop.connectAccountId,
                      returnUrl,
                      refreshUrl,
                      undefined,
                      shopSlug,
                    );
                    window.location.href = url;
                  } catch (err) {
                    console.error("Failed to create account link:", err);
                    setError(true);
                  } finally {
                    setAccountLinkCreatePending(false);
                  }
                }}
              >
                {hasOutstandingRequirements ? "Complete Additional Requirements" : "Complete Stripe onboarding"}
              </Button>
            )}
          </div>
        )}

        {error && <p className="error">Something went wrong!</p>}

        {(shop?.connectAccountId || accountLinkCreatePending) && (
          <div className="dev-callout mt-4">
            {shop?.connectAccountId && (
              <p>
                Your connected account ID is: <code className="bold">{shop.connectAccountId}</code>
              </p>
            )}
            {accountLinkCreatePending && <p>Creating account onboarding link...</p>}
          </div>
        )}
      </div>
    </div>
  );
}
