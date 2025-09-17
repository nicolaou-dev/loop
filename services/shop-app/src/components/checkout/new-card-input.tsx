"use client";

import { useImperativeHandle } from "react";
import {
  Elements,
  CardElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";

interface NewCardInputProps {
  checkoutId: string;
  saveDetails?: boolean;
  connectedAccountId?: string;
  ref?: React.Ref<NewCardInputHandle>;
}

export interface NewCardInputHandle {
  createPaymentMethod: () => Promise<{
    paymentMethodId?: string;
    error?: string;
  }>;
}

// Inner component that uses Stripe hooks
function CardInputInner({ ref }: { ref?: React.Ref<NewCardInputHandle> }) {
  const stripe = useStripe();
  const elements = useElements();

  useImperativeHandle(ref, () => ({
    createPaymentMethod: async () => {
      if (!stripe || !elements) {
        return { error: "Payment form not properly initialized" };
      }

      const cardElement = elements.getElement(CardElement);
      if (!cardElement) {
        return { error: "Card details not found" };
      }

      try {
        const pm = await stripe.createPaymentMethod({
          type: "card",
          card: cardElement,
        });

        if (pm.error) {
          return {
            error: pm.error.message || "Failed to create payment method",
          };
        }
        return { paymentMethodId: pm.paymentMethod.id };
      } catch (err) {
        console.error("Setup intent error:", err);
        return { error: "Failed to process payment method" };
      }
    },
  }));

  return (
    <div>
      <div className="text-gray-500 mb-2 font-medium">Payment</div>
      <CardElement
        options={{
          hidePostalCode: true,
          style: {
            base: {
              fontFamily: "system-ui, sans-serif",
              fontSize: "14px",
              color: "#374151",
              "::placeholder": {
                color: "#9ca3af",
                fontSize: "14px",
              },
            },
          },
        }}
        className="text-sm w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
    </div>
  );
}

const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!,
);

export function NewCardInput({ ref }: NewCardInputProps) {
  return (
    <Elements stripe={stripePromise}>
      <CardInputInner ref={ref} />
    </Elements>
  );
}
