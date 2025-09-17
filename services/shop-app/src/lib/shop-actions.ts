import { Shop } from "@buf/loopmart_loopmart.bufbuild_es/shop/v1/shop_pb";
import { createServerApiClients } from "./api-clients";

export async function getShopBySlug(shopSlug: string): Promise<Shop | null> {
  try {
    const { shopClient } = createServerApiClients();

    const response = await shopClient.get({
      slug: shopSlug,
    });

    const shop = response.shop;
    if (!shop) {
      return null;
    }

    return shop;
  } catch (error) {
    console.error("Error fetching shop:", error);
    return null;
  }
}

export async function getAllShops(): Promise<Shop[]> {
  try {
    const { shopClient } = createServerApiClients();

    const response = await shopClient.list({});

    return response.shops;
  } catch (error) {
    console.error("Error fetching shops:", error);
    return [];
  }
}
