import { PageContextServer } from "vike/types";

import { makeOrderClient } from "@/api/orders";

export { data };
export type Data = Awaited<ReturnType<typeof data>>;

async function data(pageContext: PageContextServer) {
  const pageSize = Number(pageContext.urlParsed.search.pageSize || "10");
  const pageToken = String(pageContext.urlParsed.search.pageToken || "");
  const shopSlug = pageContext.routeParams?.['shop-slug'];

  const client = makeOrderClient(pageContext.headers?.cookie, shopSlug);
  try {
    // Fetch orders from the service with pagination
    const response = await client.listOrders({
      pageSize,
      page: 1,
    });

    return {
      orders: response.orders,
      pageSize,
      pageToken,
    };
  } catch (error) {
    console.error("Error fetching orders:", error);
    return {
      orders: [],
      pageSize,
      pageToken,
      error: "Failed to fetch orders",
    };
  }
}
