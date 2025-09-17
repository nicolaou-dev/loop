"use server";

import { createServerApiClients } from "@/lib/api-clients";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

export async function addToCartAction(
  shopId: string,
  shopSlug: string,
  variantId: string,
  quantity: number = 1,
) {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();
    console.log("Cookie Header:", cookieHeader);

    const { cartClient } = createServerApiClients(cookieHeader);

    const result = await cartClient.setLineItem({
      shopId,
      variantId,
      newQty: quantity,
    });
    console.log("Add to cart result:", result);

    // Revalidate any pages that might show cart data
    revalidatePath(`/s/${shopSlug}`);
    revalidatePath(`/s/${shopSlug}/cart`);
    revalidatePath(`/cart`);

    return {
      success: true,
      error: null,
    };
  } catch (error) {
    console.error("Failed to add item to cart:", error);
    return {
      success: false,
      error: "Failed to add item to cart",
    };
  }
}

export async function updateCartQuantityAction(
  shopId: string,
  shopSlug: string,
  variantId: string,
  quantity: number,
) {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const { cartClient } = createServerApiClients(cookieHeader);

    await cartClient.setLineItem({
      shopId,
      variantId,
      newQty: quantity,
    });

    revalidatePath(`/s/${shopSlug}/cart`);
    revalidatePath(`/cart`);

    return {
      success: true,
      error: null,
    };
  } catch (error) {
    console.error("Failed to update cart quantity:", error);
    return {
      success: false,
      error: "Failed to update quantity",
    };
  }
}

export async function removeFromCartAction(
  shopId: string,
  shopSlug: string,
  variantId: string,
) {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const { cartClient } = createServerApiClients(cookieHeader);

    await cartClient.setLineItem({
      shopId,
      variantId,
      newQty: 0, // Setting quantity to 0 removes the item
    });

    revalidatePath(`/s/${shopSlug}/cart`);
    revalidatePath(`/cart`);

    return {
      success: true,
      error: null,
    };
  } catch (error) {
    console.error("Failed to remove item from cart:", error);
    return {
      success: false,
      error: "Failed to remove item",
    };
  }
}

export async function getAllCartsCountAction() {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    // Use fake shop slug for member plugin when listing all carts
    const { cartClient } = createServerApiClients(cookieHeader);

    const response = await cartClient.listCarts({});
    const carts = response.carts || [];

    // Calculate total items across all carts
    const totalItems = carts.reduce((total, cart) => {
      return total + (cart.totalItems || 0);
    }, 0);

    return {
      success: true,
      totalItems,
    };
  } catch (error) {
    console.error("Failed to get all carts count:", error);
    return {
      success: false,
      totalItems: 0,
    };
  }
}

export async function syncCartAction(shopId: string) {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const { cartClient } = createServerApiClients(cookieHeader);

    await cartClient.syncCart({
      shopId,
    });

    return {
      success: true,
      error: null,
    };
  } catch (error) {
    console.error("Failed to sync cart:", error);
    return {
      success: false,
      error: "Failed to sync cart",
    };
  }
}
