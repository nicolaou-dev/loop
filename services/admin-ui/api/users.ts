import { createClient, Interceptor } from "@connectrpc/connect";
import { createConnectTransport } from "@connectrpc/connect-web";
import { UserService } from "@buf/loopmart_loopmart.bufbuild_es/user/v1/user_pb";

export function makeUserClient(cookie?: string) {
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

  const client = createClient(UserService, transport);
  return client;
}