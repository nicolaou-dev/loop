import { createClient, Interceptor } from "@connectrpc/connect";
import { createConnectTransport } from "@connectrpc/connect-web";
import { OrderService } from "@buf/loopmart_loopmart.bufbuild_es/order/v1/order_pb";

export function makeOrderClient(cookie?: string, shopSlug?: string) {
  const baseUrl = "https://api.loopmart.co";

  const authInterceptor: Interceptor = (next) => async (req) => {
    if (cookie) {
      req.header.set("cookie", cookie);
    }

    if (shopSlug) {
      req.header.set("x-shop-slug", shopSlug);
    }
    return await next(req);
  };

  const transport = createConnectTransport({
    baseUrl,
    interceptors: [authInterceptor],
    fetch: (input, init) => fetch(input, { ...init, credentials: "include" }),
  });

  const client = createClient(OrderService, transport);
  return client;
}
