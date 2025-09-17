import { createClient, Interceptor } from "@connectrpc/connect";
import { createConnectTransport } from "@connectrpc/connect-web";
import { ShopService } from "@buf/loopmart_loopmart.bufbuild_es/shop/v1/shop_pb";

export function makeShopClient(cookie?: string) {
  const baseUrl = "https://api.loopmart.co";

  const authInterceptor: Interceptor = (next) => async (req) => {
    if (cookie) {
      req.header.set("cookie", cookie);
    }
    return await next(req);
  };

  const transport = createConnectTransport({
    baseUrl,
    interceptors: [authInterceptor],
    fetch: (input, init) => fetch(input, { ...init, credentials: "include" }),
  });

  const client = createClient(ShopService, transport);
  return client;
}

export async function createShop(name: string, ownerId: string, phone?: string, cookie?: string) {
  const client = makeShopClient(cookie);

  const response = await client.create({
    name,
    ownerId,
    phone,
  });

  return response.shop;
}

export async function listShops(cookie?: string) {
  const client = makeShopClient(cookie);

  const response = await client.listUserShops({});

  return response.shops;
}

export async function getShopBySlug(slug: string, cookie?: string) {
  const client = makeShopClient(cookie);

  const response = await client.get({ slug });
  console.log("getShopBySlug response:", response);

  return response.shop;
}

export async function listBalanceTransactions(
  shopId: string,
  options?: {
    limit?: number;
    startingAfter?: string;
    endingBefore?: string;
  },
  cookie?: string,
) {
  const client = makeShopClient(cookie);

  const response = await client.listBalanceTransactions({
    shopId,
    limit: options?.limit,
    startingAfter: options?.startingAfter,
    endingBefore: options?.endingBefore,
  });

  return {
    transactions: response.transactions,
    hasMore: response.hasMore,
  };
}

export async function getBalance(shopId: string, cookie?: string) {
  const client = makeShopClient(cookie);

  const response = await client.getBalance({
    shopId,
  });

  return response.balances;
}
