"use client";

import React, { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useForm, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AddressSelector } from "./address-selector";
import { AddressForm } from "./address-form";
import { PaymentMethodSelector } from "./payment-method-selector";
import { NewCardInput } from "./new-card-input";
import { ShippingMethodSelector } from "./shipping-method-selector";
import { Button } from "../ui/button";
import { Comfortaa } from "next/font/google";
import { checkoutFormSchema, type CheckoutForm } from "@/lib/checkout-schemas";
import { EllipsisVertical } from "lucide-react";
import { NewCardInputHandle } from "./new-card-input";
import { RememberMe } from "./remember-me";
import { GetCheckoutResponse } from "@buf/loopmart_loopmart.bufbuild_es/checkout/v1/checkout_pb";
import { PaymentMethod } from "@buf/loopmart_loopmart.bufbuild_es/payment/v1/payment_pb";
import { ShippingMethod } from "@/lib/checkout-actions";
import { checkoutClient } from "@/lib/api-clients";
import { Address } from "@buf/loopmart_loopmart.bufbuild_es/address/v1/address_pb";
import { loadStripe } from "@stripe/stripe-js";
import { formatPrice } from "@/lib/price-utils";

const comfortaa = Comfortaa({
  subsets: ["latin"],
});

interface CheckoutFormProps {
  checkout: GetCheckoutResponse;
  addresses: Address[];
  paymentMethods: PaymentMethod[];
  shippingMethods: ShippingMethod[];
}

export function CheckoutForm({
  checkout,
  addresses,
  paymentMethods,
  shippingMethods,
}: CheckoutFormProps) {
  const router = useRouter();
  const paymentMethodRef = useRef<NewCardInputHandle>(null);
  const [saveDetails, setSaveDetails] = useState(
    checkout.userId ? true : false,
  );
  const [isLoading, setIsLoading] = useState(false);

  // Extract values from checkout
  const { checkoutId, subtotal, customer, shippingAddress } = checkout;

  // Set up React Hook Form with Zod validation
  const form = useForm<CheckoutForm>({
    resolver: zodResolver(checkoutFormSchema),
    defaultValues: {
      email: customer?.email || "",
      addressId: addresses.length > 0 ? addresses[0].id : undefined,
      paymentMethodId:
        paymentMethods.length > 0 ? paymentMethods[0].id : undefined,
      shippingMethodId:
        shippingMethods.length > 0 ? shippingMethods[0].id : "standard",
      country: "CY",
      name: customer?.name,
      line1: shippingAddress?.line1,
      line2: shippingAddress?.line2,
      city: shippingAddress?.city,
      postalCode: shippingAddress?.postalCode,
      phone: shippingAddress?.phone || customer?.phone,
    },
    mode: "onSubmit",
  });

  const {
    handleSubmit,
    formState: { errors },
    setError: setFormError,
    clearErrors,
    getValues,
  } = form;

  // Get shipping method for price calculation
  const selectedShippingMethodId = getValues("shippingMethodId");

  // Calculate shipping cost based on selected method
  const selectedShippingMethod = shippingMethods.find(
    (sm) => sm.id === selectedShippingMethodId,
  );
  const shippingCostInCents = selectedShippingMethod?.price || 500; // Default 500 cents (€5.00)
  const subtotalAsNumber = Number(subtotal);
  const totalInCents = subtotalAsNumber + shippingCostInCents;

  const onSubmit = async (data: CheckoutForm) => {
    setIsLoading(true);
    clearErrors();

    try {
      const save = saveDetails && !data.paymentMethodId;

      const paymentMethodId =
        data.paymentMethodId ||
        (await paymentMethodRef?.current?.createPaymentMethod())
          ?.paymentMethodId;

      // Debug: Log form data
      console.log("Form data:", data);
      console.log("Addresses length:", addresses.length);
      console.log("Payment method id: ", paymentMethodId);

      const processResult = await checkoutClient.processCheckout({
        checkoutId: checkoutId,
        email: data.email,
        paymentMethodId: paymentMethodId,
        saveDetails: save,
        addressInfo:
          data.addressId && data.addressId.trim() !== ""
            ? {
                case: "addressId",
                value: data.addressId,
              }
            : {
                case: "newAddress",
                value: {
                  name: data.name,
                  line1: data.line1,
                  line2: data.line2,
                  city: data.city,
                  postalCode: data.postalCode,
                  country: "CY",
                  phone: data.phone,
                },
              },
      });

      if (!processResult.paymentIntentClientSecret) {
        throw new Error("Failed to process checkout");
      }

      const stripeSeller = await loadStripe(
        process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!,
        { stripeAccount: checkout.shop?.connectAccountId! },
      );

      if (!stripeSeller) {
        return { error: "Stripe not properly initialized" };
      }

      try {
        const { error, paymentIntent } = await stripeSeller.confirmCardPayment(
          processResult.paymentIntentClientSecret,
        );

        if (error || !paymentIntent?.id) {
          return { error: error?.message || "Failed to confirm payment" };
        }

        // Complete the checkout to mark it as complete
        const { completeCheckoutAction } = await import(
          "@/lib/checkout-actions"
        );
        const completeResult = await completeCheckoutAction(checkoutId);

        if (!completeResult.success) {
          console.error("Failed to complete checkout:", completeResult);
          // Continue anyway to avoid losing the order
        }

        // Redirect to order confirmation page which will fulfill the checkout
        router.push(`/order-confirmation?checkout_id=${checkoutId}`);
      } catch (err) {
        console.error("Card payment error:", err);
        return { error: "Failed to process card payment" };
      }
    } catch (err) {
      console.error("Checkout error:", err);
      setFormError("root", {
        message:
          err instanceof Error ? err.message : "An unexpected error occurred",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <FormProvider {...form}>
      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="space-y-6 pb-6 px-1 text-sm">
          {!checkout.userId && (
            <>
              <div className="text-sm text-blue-700">
                — <span className="text-xs">Express Checkout</span>
              </div>
              <div>
                <Button className="mb-0 bg-blue-700 w-full gap-0 py-6">
                  <div className="mb-0 text-white flex items-center justify-center py-8 w-full gap-0">
                    <p
                      className={`text-xl font-bold tracking-[-0.08em] ${comfortaa.className}`}
                    >
                      l
                      <span className="tracking-[-0.22em] ml-0.4 mr-[0.10em]">
                        oo
                      </span>
                      p
                    </p>

                    <span className="ml-1 border text-white text-sm border-white-700 rounded-sm px-1 py-0.5 font-medium">
                      Pay
                    </span>
                  </div>
                </Button>
              </div>

              <div className="mt-6 text-gray-500">
                <div>
                  — <span className="text-xs">OR</span>
                </div>
              </div>
            </>
          )}
          <div className="flex items-center justify-between w-full">
            <div className="w-full">
              <div className="text-gray-500 font-medium w-full">Contact</div>
              {!checkout?.userId && (
                <div className="mt-2 w-full">
                  <label htmlFor="email" className="sr-only">
                    Email
                  </label>
                  <input
                    type="email"
                    id="email"
                    {...form.register("email")}
                    className={`bg-white w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50 disabled:text-gray-500 ${
                      errors.email ? "border-red-300" : "border-gray-200"
                    }`}
                    placeholder="Email"
                  />
                  {errors.email && (
                    <p className="mt-1 text-sm text-red-600">
                      {errors.email.message}
                    </p>
                  )}
                </div>
              )}

              {checkout?.userId && <p>{customer?.email}</p>}
            </div>
            {checkout?.userId && (
              <EllipsisVertical className="text-gray-500 h-4 w-5" />
            )}
          </div>

          {/* Address Section */}
          {addresses.length === 0 ? (
            <AddressForm form={form} />
          ) : (
            <AddressSelector checkoutId={checkoutId} addresses={addresses} />
          )}

          {/* Shipping Section */}
          <ShippingMethodSelector shippingMethods={shippingMethods} />

          {/* Payment Section */}
          {paymentMethods.length === 0 ? (
            <NewCardInput ref={paymentMethodRef} checkoutId={checkoutId} />
          ) : (
            <PaymentMethodSelector
              checkoutId={checkoutId}
              paymentMethods={paymentMethods}
            />
          )}

          {!checkout.userId && (
            <RememberMe
              saveDetails={saveDetails}
              setSaveDetails={() => setSaveDetails(!saveDetails)}
            />
          )}
        </div>

        <div className="space-y-1 text-sm border-t border-gray-200 py-6">
          <div className="font-medium text-black mb-4">
            <div>Summary</div>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Subtotal</span>
            <span>{formatPrice(subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Shipping</span>
            <span>{formatPrice(shippingCostInCents)}</span>
          </div>
          <div className="flex justify-between font-semibold text-base pt-2">
            <span>Total</span>
            <span>{formatPrice(totalInCents)}</span>
          </div>
        </div>

        {errors.root && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
            {errors.root.message}
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="w-full bg-blue-700 text-white py-3 px-4 rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-700 transition-colors"
        >
          {isLoading ? (
            <div className="flex items-center justify-center">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
              Processing...
            </div>
          ) : (
            "Pay Now"
          )}
        </button>

        {customer?.email && (
          <div className="mb-0 text-blue-700 flex items-center justify-center py-8 w-full gap-0">
            <p
              className={`text-xl font-bold tracking-[-0.08em] ${comfortaa.className}`}
            >
              l<span className="tracking-[-0.22em] ml-0.4 mr-[0.10em]">oo</span>
              p
            </p>

            <span className="ml-1 border text-sm border-blue-700 rounded-sm px-1 py-0.5 font-medium">
              Pay
            </span>
          </div>
        )}
      </form>
    </FormProvider>
  );
}
