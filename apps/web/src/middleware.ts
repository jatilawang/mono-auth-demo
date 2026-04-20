const requestIdHeader = "x-request-id";
const hstsValue = "max-age=31536000; includeSubDomains";
export const cspValue = [
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
].join("; ");

export const shouldDisableCaching = (pathname: string) =>
  pathname.startsWith("/api/") ||
  pathname.startsWith("/dashboard") ||
  pathname.startsWith("/profile");

export const applyWebResponseHeaders = (request: Request, response: Response) => {
  const requestId =
    request.headers.get(requestIdHeader)?.trim() || crypto.randomUUID();
  response.headers.set(requestIdHeader, requestId);
  response.headers.set("content-security-policy", cspValue);
  response.headers.set("cross-origin-opener-policy", "same-origin");
  response.headers.set("permissions-policy", "camera=(), microphone=(), geolocation=()");
  response.headers.set("referrer-policy", "strict-origin-when-cross-origin");
  response.headers.set("x-content-type-options", "nosniff");
  response.headers.set("x-frame-options", "DENY");

  if (new URL(request.url).protocol === "https:") {
    response.headers.set("strict-transport-security", hstsValue);
  }

  if (shouldDisableCaching(new URL(request.url).pathname)) {
    response.headers.set("cache-control", "no-store");
  }

  return requestId;
};
