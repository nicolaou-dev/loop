import { createClient, Interceptor } from "@connectrpc/connect";
import { createConnectTransport } from "@connectrpc/connect-web";
import { FinanceService } from "@buf/loopmart_loopmart.bufbuild_es/finance/v1/finance_pb";
import { ExportFormat } from "@buf/loopmart_loopmart.bufbuild_es/finance/v1/finance_pb";

export function makeFinanceClient(cookie?: string) {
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

  const client = createClient(FinanceService, transport);
  return client;
}

export async function exportBalances(
  shopId: string,
  startDate?: Date,
  endDate?: Date,
  format: ExportFormat = ExportFormat.CSV,
  cookie?: string,
) {
  const client = makeFinanceClient(cookie);

  const response = await client.exportBalances({
    shopId,
    startDate: startDate ? { seconds: Math.floor(startDate.getTime() / 1000) } : undefined,
    endDate: endDate ? { seconds: Math.floor(endDate.getTime() / 1000) } : undefined,
    format,
  });

  return response;
}