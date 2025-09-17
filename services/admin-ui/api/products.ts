import { createClient, Interceptor } from "@connectrpc/connect";
import { createConnectTransport } from "@connectrpc/connect-web";
import { ProductService } from "@buf/loopmart_loopmart.bufbuild_es/product/v1/product_pb";

export function makeProductClient(cookie?: string, shopSlug?: string) {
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

  const client = createClient(ProductService, transport);
  return client;
}

export async function uploadProductImage(
  productId: string,
  file: File,
  cookie?: string,
  shopSlug?: string
): Promise<string> {
  const client = makeProductClient(cookie, shopSlug);
  
  // Convert file to bytes
  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  
  // Sanitize filename to match the regex pattern ^[^\s]+\.[a-zA-Z0-9]+$
  // Remove spaces and special characters, keep only alphanumeric and dots
  const sanitizedFilename = file.name
    .replace(/\s+/g, '_') // Replace spaces with underscores
    .replace(/[^a-zA-Z0-9._-]/g, '') // Remove special characters except dots, underscores, hyphens
    .replace(/_{2,}/g, '_'); // Replace multiple underscores with single underscore
  
  const response = await client.uploadImage({
    productId,
    image: bytes,
    filename: sanitizedFilename,
    contentType: file.type,
  });
  
  return response.imageUrl;
}
