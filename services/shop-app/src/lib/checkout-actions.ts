"use server";

import { createServerApiClients } from "@/lib/api-clients";
import { cookies } from "next/headers";
import { PaymentMethod } from "@buf/loopmart_loopmart.bufbuild_es/payment/v1/payment_pb";
import { ProcessCheckoutRequest } from "@buf/loopmart_loopmart.bufbuild_es/checkout/v1/checkout_pb";
import { Address } from "@buf/loopmart_loopmart.bufbuild_es/address/v1/address_pb";

// Shipping method type (in a real app, this would come from protobuf)
export interface ShippingMethod {
  id: string;
  name: string;
  description: string;
  price: number;
  estimatedDays: string;
}

export async function initCustomCheckoutAction(
  shopId: string,
  cartId?: string,
) {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const { checkoutClient } = createServerApiClients(cookieHeader);

    const response = await checkoutClient.createCheckoutSession({
      shopId,
      cartId: cartId || "", // cartId is optional for the new API
    });

    return {
      success: true,
      checkoutId: response.checkoutId,
    };
  } catch (error) {
    console.error("Failed to init custom checkout:", error);
    return {
      success: false,
      error: "Failed to initialize custom checkout",
    };
  }
}

export async function getCheckoutAction(checkoutId: string) {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const { checkoutClient } = createServerApiClients(cookieHeader);

    const response = await checkoutClient.getCheckout({
      checkoutId,
    });

    return {
      success: true,
      checkout: response,
    };
  } catch (error) {
    console.error("Failed to get checkout:", error);
    return {
      success: false,
      error: "Failed to get checkout",
    };
  }
}

export async function processCheckoutAction(request: ProcessCheckoutRequest) {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const { checkoutClient } = createServerApiClients(cookieHeader);

    const response = await checkoutClient.processCheckout(request);

    return {
      success: true,
      paymentIntentClientSecret: response.paymentIntentClientSecret,
      connectedAccountId: response.connectedAccountId,
    };
  } catch (error) {
    console.error("Failed to process checkout:", error);
    return {
      success: false,
      error: "Failed to process checkout",
    };
  }
}

export async function completeCheckoutAction(checkoutId: string) {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const { checkoutClient } = createServerApiClients(cookieHeader);

    const response = await checkoutClient.completeCheckout({
      checkoutId,
    });

    return {
      success: response.success,
      message: response.message,
    };
  } catch (error) {
    console.error("Failed to complete checkout:", error);
    return {
      success: false,
      error: "Failed to complete checkout",
    };
  }
}

export async function fulfillCheckoutAction(checkoutId: string) {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const { checkoutClient } = createServerApiClients(cookieHeader);

    const response = await checkoutClient.fulfillCheckout({
      checkoutId,
    });

    return {
      success: response.success,
      orderId: response.orderId,
      message: response.message,
    };
  } catch (error) {
    console.error("Failed to fulfill checkout:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to fulfill checkout",
    };
  }
}

export async function createSetupIntentAction(checkoutId: string) {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const { checkoutClient } = createServerApiClients(cookieHeader);

    const response = await checkoutClient.createSetupIntent({
      checkoutId,
    });

    return {
      success: true,
      setupIntentClientSecret: response.setupIntentClientSecret,
      connectedAccountId: response.connectedAccountId,
    };
  } catch (error) {
    console.error("Failed to create setup intent:", error);
    return {
      success: false,
      error: "Failed to create setup intent",
    };
  }
}

export async function getUserAddressesAction(): Promise<{
  success: boolean;
  addresses?: Address[];
  error?: string;
}> {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const { addressClient } = createServerApiClients(cookieHeader);

    const response = await addressClient.listUserAddresses({});

    return {
      success: true,
      addresses: response.addresses,
    };
  } catch (error) {
    console.error("Failed to get user addresses:", error);
    return {
      success: false,
      error: "Failed to get user addresses",
    };
  }
}

export async function getUserPaymentMethodsAction(): Promise<{
  success: boolean;
  paymentMethods?: PaymentMethod[];
  error?: string;
}> {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();
    console.log("Cookie header for payment methods:", cookieHeader);

    const { paymentClient } = createServerApiClients(cookieHeader);

    const response = await paymentClient.listUserPaymentMethods({});
    console.log("User payment methods response:", response);

    return {
      success: true,
      paymentMethods: response.paymentMethods,
    };
  } catch (error) {
    console.error("Failed to get user payment methods:", error);
    return {
      success: false,
      error: "Failed to get user payment methods",
    };
  }
}

export async function getShippingMethodsAction(): Promise<{
  success: boolean;
  shippingMethods?: ShippingMethod[];
  error?: string;
}> {
  try {
    // Simulate network delay
    await new Promise((resolve) => setTimeout(resolve, 100));

    // Fake shipping methods data
    const shippingMethods: ShippingMethod[] = [
      {
        id: "standard",
        name: "Standard Delivery",
        description: "Regular delivery to your address",
        price: 500, // Price in cents (€5.00)
        estimatedDays: "3-5 business days",
      },
      {
        id: "express",
        name: "Express Delivery",
        description: "Faster delivery option",
        price: 1200, // Price in cents (€12.00)
        estimatedDays: "1-2 business days",
      },
      {
        id: "overnight",
        name: "Overnight Delivery",
        description: "Next day delivery",
        price: 2500, // Price in cents (€25.00)
        estimatedDays: "Next business day",
      },
    ];

    return {
      success: true,
      shippingMethods,
    };
  } catch (error) {
    console.error("Failed to get shipping methods:", error);
    return {
      success: false,
      error: "Failed to get shipping methods",
    };
  }
}
