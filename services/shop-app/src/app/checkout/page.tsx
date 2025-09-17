import { redirect } from "next/navigation";
import {
  getCheckoutAction,
  getUserAddressesAction,
  getUserPaymentMethodsAction,
  getShippingMethodsAction,
} from "@/lib/checkout-actions";
import { CheckoutHeading } from "@/components/checkout/checkout-heading";
import { CheckoutItems } from "@/components/checkout/checkout-items";
import { CheckoutForm } from "@/components/checkout/checkout-form";

interface CheckoutPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function CheckoutPage({
  searchParams,
}: CheckoutPageProps) {
  const params = await searchParams;
  const checkoutId = params.checkoutId as string;

  if (!checkoutId) {
    redirect("/cart");
  }
  const checkoutResult = await getCheckoutAction(checkoutId);

  // Fetch checkout, addresses, payment methods, and shipping methods in parallel
  const [addressesResult, paymentsResult, shippingResult] = checkoutResult
    .checkout?.userId
    ? await Promise.all([
        getUserAddressesAction(),
        getUserPaymentMethodsAction(),
        getShippingMethodsAction(),
      ])
    : [
        {
          success: true,
          addresses: [],
        },
        {
          success: true,
          paymentMethods: [],
        },
        {
          success: true,
          shippingMethods: [],
        },
      ];

  if (!checkoutResult.success || !checkoutResult.checkout) {
    throw new Error(checkoutResult.error || "Failed to get checkout");
  }

  const checkout = checkoutResult.checkout;
  const addresses = addressesResult.success
    ? addressesResult.addresses || []
    : [];
  const paymentMethods = paymentsResult.success
    ? paymentsResult.paymentMethods || []
    : [];
  const shippingMethods = shippingResult.success
    ? shippingResult.shippingMethods || []
    : [];

  return (
    <div className="min-h-screen bg-white p-6">
      <div className="max-w-md mx-auto">
        <CheckoutHeading phone={checkout.shop?.phone} checkout={checkout} />
        <CheckoutItems checkout={checkout} />
        <CheckoutForm
          checkout={checkout}
          addresses={addresses}
          paymentMethods={paymentMethods}
          shippingMethods={shippingMethods}
        />
      </div>
    </div>
  );
}
