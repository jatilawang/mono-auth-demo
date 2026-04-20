const sameSiteMap = {
  lax: "Lax",
  none: "None",
  strict: "Strict",
} as const;

type CookieOptions = {
  httpOnly?: boolean;
  maxAge?: number;
  path?: string;
  sameSite?: keyof typeof sameSiteMap;
  secure?: boolean;
};

export const appendResponseCookie = (
  response: Response,
  name: string,
  value: string,
  options: CookieOptions = {},
) => {
  const parts = [`${name}=${encodeURIComponent(value)}`];

  if (options.maxAge !== undefined) {
    parts.push(`Max-Age=${Math.max(0, Math.floor(options.maxAge))}`);
  }

  parts.push(`Path=${options.path ?? "/"}`);

  if (options.httpOnly) {
    parts.push("HttpOnly");
  }

  if (options.sameSite) {
    parts.push(`SameSite=${sameSiteMap[options.sameSite]}`);
  }

  if (options.secure) {
    parts.push("Secure");
  }

  const setCookieValue = parts.join("; ");

  try {
    response.headers.append("set-cookie", setCookieValue);
    return response;
  } catch {
    const mutableResponse = new Response(response.body, {
      headers: new Headers(response.headers),
      status: response.status,
      statusText: response.statusText,
    });

    mutableResponse.headers.append("set-cookie", setCookieValue);
    return mutableResponse;
  }
};

export const getRequestCookie = (request: Request, name: string) => {
  const cookieHeader = request.headers.get("cookie");

  if (!cookieHeader) {
    return undefined;
  }

  for (const part of cookieHeader.split(";")) {
    const separatorIndex = part.indexOf("=");

    if (separatorIndex === -1) {
      continue;
    }

    const cookieName = part.slice(0, separatorIndex).trim();

    if (cookieName !== name) {
      continue;
    }

    return decodeURIComponent(part.slice(separatorIndex + 1).trim());
  }

  return undefined;
};
