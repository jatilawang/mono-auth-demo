import { randomUUID } from "node:crypto";

const requestIdHeader = "x-request-id";

const mergeHeaders = (
  headers: HeadersInit | undefined,
  requestId: string,
): Headers => {
  const merged = new Headers(headers);
  merged.set(requestIdHeader, requestId);
  return merged;
};

export const getRequestId = (request: Request) =>
  request.headers.get(requestIdHeader)?.trim() || randomUUID();

export const logWebEvent = (
  event: string,
  context: Record<string, unknown> = {},
) => {
  console.log(
    JSON.stringify({
      event,
      service: "web",
      timestamp: new Date().toISOString(),
      ...context,
    }),
  );
};

export const createRequestContext = (request: Request, route: string) => {
  const requestId = getRequestId(request);
  const startedAt = Date.now();

  return {
    requestId,
    complete: (status: number, context: Record<string, unknown> = {}) => {
      logWebEvent("web.request_completed", {
        durationMs: Date.now() - startedAt,
        method: request.method,
        requestId,
        route,
        status,
        ...context,
      });
    },
    json: (
      payload: unknown,
      init?: ResponseInit,
      context: Record<string, unknown> = {},
    ) => {
      const status = init?.status ?? 200;
      const response = Response.json(payload, {
        ...init,
        headers: mergeHeaders(init?.headers, requestId),
      });

      logWebEvent("web.request_completed", {
        durationMs: Date.now() - startedAt,
        method: request.method,
        requestId,
        route,
        status,
        ...context,
      });

      return response;
    },
  };
};
