import { createClient, Interceptor } from "@connectrpc/connect";
import { createGrpcWebTransport } from "@connectrpc/connect-web";
import { ProductService } from "@buf/loopmart_loopmart.bufbuild_es/product/v1/product_pb";
import { CartService } from "@buf/loopmart_loopmart.bufbuild_es/cart/v1/cart_pb";
import { CheckoutService } from "@buf/loopmart_loopmart.bufbuild_es/checkout/v1/checkout_pb";
import { OrderService } from "@buf/loopmart_loopmart.bufbuild_es/order/v1/order_pb";
import { ShopService } from "@buf/loopmart_loopmart.bufbuild_es/shop/v1/shop_pb";
import { propagate } from "./set-cookies";
import { AddressService } from "@buf/loopmart_loopmart.bufbuild_es/address/v1/address_pb";
import { UserService } from "@buf/loopmart_loopmart.bufbuild_es/user/v1/user_pb";
import { PaymentService } from "@buf/loopmart_loopmart.bufbuild_es/payment/v1/payment_pb";

// Re-export types
export type { Product, ProductVariant, SelectedOption as ProductSelectedOption } from "@buf/loopmart_loopmart.bufbuild_es/product/v1/product_pb";

const baseUrl = process.env.NEXT_PUBLIC_API_URL || "https://api.loopmart.co";

// Auth interceptor - handles both client and server side
const authInterceptor: Interceptor = (next) => async (req) => {
  // Check if we're on server-side and have cookies passed in
  const serverCookies = (req as { serverCookies?: string }).serverCookies;
  if (serverCookies) {
    req.header.set("cookie", serverCookies);
  }

  return await next(req);
};

const transport = createGrpcWebTransport({
  baseUrl,
  interceptors: [authInterceptor],
  // Include credentials for cross-origin requests
  fetch: (input, init) =>
    fetch(input, {
      ...init,
      credentials: "include",
    }),
});

// Create service clients
export const productClient = createClient(ProductService, transport);
export const cartClient = createClient(CartService, transport);
export const checkoutClient = createClient(CheckoutService, transport);
export const orderClient = createClient(OrderService, transport);
export const shopClient = createClient(ShopService, transport);
export const addressClient = createClient(AddressService, transport);
export const userClient = createClient(UserService, transport);
export const paymentClient = createClient(PaymentService, transport);

// Server-side API client factory
export function createServerApiClients(cookies?: string) {
  const serverAuthInterceptor: Interceptor = (next) => async (req) => {
    if (cookies) {
      req.header.set("cookie", cookies);
    }
    const res = await next(req);
    await propagate(res.header.getSetCookie() ?? []);

    return res;
  };

  const serverTransport = createGrpcWebTransport({
    baseUrl,
    interceptors: [serverAuthInterceptor],
  });

  return {
    productClient: createClient(ProductService, serverTransport),
    cartClient: createClient(CartService, serverTransport),
    checkoutClient: createClient(CheckoutService, serverTransport),
    orderClient: createClient(OrderService, serverTransport),
    shopClient: createClient(ShopService, serverTransport),
    addressClient: createClient(AddressService, serverTransport),
    userClient: createClient(UserService, serverTransport),
    paymentClient: createClient(PaymentService, serverTransport),
  };
}
