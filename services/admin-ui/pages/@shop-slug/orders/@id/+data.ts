import { PageContextServer } from "vike/types";

import { makeOrderClient } from "@/api/orders";

export { data };
export type Data = Awaited<ReturnType<typeof data>>;

async function data(pageContext: PageContextServer) {
  const orderId = pageContext.routeParams.id;
  const shopSlug = pageContext.routeParams?.['shop-slug'];

  if (!orderId) {
    throw new Error("Order ID is required");
  }

  const client = makeOrderClient(pageContext.headers?.cookie, shopSlug);

  try {
    const response = await client.getOrder({
      id: orderId,
    });

    return {
      order: response.order,
    };
  } catch (error) {
    console.error("Error fetching order:", error);
    return {
      order: null,
      error: "Failed to fetch order details",
    };
  }
}

