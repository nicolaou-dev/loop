import { createClient, Interceptor } from "@connectrpc/connect";
import { createConnectTransport } from "@connectrpc/connect-web";
import { ConnectAccountService } from "@buf/loopmart_loopmart.bufbuild_es/connect_account/v1/connect_account_pb";

export function makeConnectAccountClient(cookie?: string, shopSlug?: string) {
  const baseUrl = "https://api.loopmart.co";

  const authInterceptor: Interceptor = (next) => async (req) => {
    if (cookie) {
      req.header.set("cookie", cookie);
    }
    if (shopSlug) {
      req.header.set("X-Shop-Slug", shopSlug);
    }
    return await next(req);
  };

  const transport = createConnectTransport({
    baseUrl,
    interceptors: [authInterceptor],
    fetch: (input, init) => fetch(input, { ...init, credentials: "include" }),
  });

  const client = createClient(ConnectAccountService, transport);
  return client;
}

export async function createConnectAccount(cookie?: string, shopSlug?: string) {
  const client = makeConnectAccountClient(cookie, shopSlug);

  const response = await client.createConnectAccount({});

  return response.account;
}

export async function createConnectAccountLink(accountId: string, returnUrl: string, refreshUrl: string, cookie?: string, shopSlug?: string) {
  const client = makeConnectAccountClient(cookie, shopSlug);

  const response = await client.createConnectAccountLink({
    account: accountId,
    returnUrl: returnUrl,
    refreshUrl: refreshUrl,
  });

  return response.url;
}

export async function getAccountStatus(accountId: string, cookie?: string, shopSlug?: string) {
  const client = makeConnectAccountClient(cookie, shopSlug);

  const response = await client.getAccountStatus({
    account: accountId,
  });

  return response;
}

export async function createComponentSession(accountId: string, components: string[], cookie?: string, shopSlug?: string) {
  const client = makeConnectAccountClient(cookie, shopSlug);

  const response = await client.createComponentSession({
    account: accountId,
    components: components,
  });

  return response.clientSecret;
}