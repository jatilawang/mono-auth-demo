import { createReadStream } from "node:fs";
import { access, readFile, stat } from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { Readable } from "node:stream";

import { logWebEvent } from "@/features/observability/server/http";
import { applyWebResponseHeaders } from "@/middleware";

import { handleApiRequest } from "./routes";

const textEncoder = new TextEncoder();

const contentTypes = new Map([
  [".css", "text/css; charset=utf-8"],
  [".html", "text/html; charset=utf-8"],
  [".ico", "image/x-icon"],
  [".js", "text/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".svg", "image/svg+xml; charset=utf-8"],
  [".woff", "font/woff"],
  [".woff2", "font/woff2"],
]);

type StaticMode = "none" | "spa";

type WebServerOptions = {
  port: number;
  staticMode: StaticMode;
};

const getHeaderValue = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value.join(", ") : value;

const getRequestOrigin = (request: http.IncomingMessage, port: number) => {
  const forwardedProto = getHeaderValue(request.headers["x-forwarded-proto"]);
  const forwardedHost = getHeaderValue(request.headers["x-forwarded-host"]);
  const host = forwardedHost ?? request.headers.host ?? `127.0.0.1:${port}`;
  const protocol = forwardedProto ?? "http";

  return `${protocol}://${host}`;
};

const toWebRequest = (request: http.IncomingMessage, port: number) => {
  const origin = getRequestOrigin(request, port);
  const url = new URL(request.url ?? "/", origin);
  const headers = new Headers();

  for (const [name, value] of Object.entries(request.headers)) {
    if (value === undefined) {
      continue;
    }

    if (Array.isArray(value)) {
      for (const item of value) {
        headers.append(name, item);
      }
      continue;
    }

    headers.set(name, value);
  }

  const method = request.method ?? "GET";
  const canHaveBody = !["GET", "HEAD"].includes(method);

  return new Request(url, {
    body: canHaveBody ? (Readable.toWeb(request) as BodyInit) : undefined,
    headers,
    method,
    ...(canHaveBody
      ? ({
          duplex: "half",
        } as RequestInit)
      : {}),
  });
};

const writeNodeResponse = async (
  nodeResponse: http.ServerResponse,
  webResponse: Response,
) => {
  nodeResponse.statusCode = webResponse.status;
  nodeResponse.statusMessage = webResponse.statusText;

  const responseHeaders = new Headers(webResponse.headers);
  const setCookies = responseHeaders.getSetCookie();

  if (setCookies.length > 0) {
    nodeResponse.setHeader("set-cookie", setCookies);
    responseHeaders.delete("set-cookie");
  }

  for (const [name, value] of responseHeaders.entries()) {
    nodeResponse.setHeader(name, value);
  }

  if (!webResponse.body) {
    nodeResponse.end();
    return;
  }

  const stream = Readable.fromWeb(
    webResponse.body as unknown as import("node:stream/web").ReadableStream,
  );
  stream.on("error", () => nodeResponse.destroy());
  stream.pipe(nodeResponse);
};

const buildStaticFileResponse = async (filePath: string) => {
  const extension = path.extname(filePath).toLowerCase();
  const headers = new Headers({
    "content-type":
      contentTypes.get(extension) ?? "application/octet-stream",
  });

  const body = Readable.toWeb(createReadStream(filePath)) as BodyInit;
  return new Response(body, { headers, status: 200 });
};

const buildSpaFallbackResponse = async (clientRoot: string) => {
  const indexPath = path.join(clientRoot, "index.html");
  const html = await readFile(indexPath, "utf8");

  return new Response(textEncoder.encode(html), {
    headers: {
      "content-type": "text/html; charset=utf-8",
    },
    status: 200,
  });
};

const serveStaticAsset = async (request: Request) => {
  const clientRoot = path.resolve(process.cwd(), "dist/client");
  const pathname = decodeURIComponent(new URL(request.url).pathname);
  const normalizedPath =
    pathname === "/" ? "/index.html" : pathname.replace(/\/+$/, "");
  const relativePath = normalizedPath.replace(/^\/+/, "");
  const assetPath = path.resolve(clientRoot, relativePath);

  if (!assetPath.startsWith(clientRoot)) {
    return Response.json(
      {
        error: "forbidden",
        message: "Path asset tidak diizinkan.",
      },
      { status: 403 },
    );
  }

  if (pathname === "/favicon.ico") {
    return new Response(null, { status: 204 });
  }

  try {
    await access(assetPath);
    const assetStats = await stat(assetPath);

    if (assetStats.isFile()) {
      return buildStaticFileResponse(assetPath);
    }
  } catch {
    return buildSpaFallbackResponse(clientRoot);
  }

  return buildSpaFallbackResponse(clientRoot);
};

const buildErrorResponse = (error: unknown) => {
  const message =
    error instanceof Error ? error.message : "Internal server error.";

  return Response.json(
    {
      error: "internal_error",
      message,
    },
    { status: 500 },
  );
};

const handleIncomingRequest = async (
  nodeRequest: http.IncomingMessage,
  nodeResponse: http.ServerResponse,
  options: WebServerOptions,
) => {
  const request = toWebRequest(nodeRequest, options.port);
  let response: Response;

  try {
    const pathname = new URL(request.url).pathname;
    response = pathname.startsWith("/api/")
      ? await handleApiRequest(request)
      : options.staticMode === "spa"
        ? await serveStaticAsset(request)
        : Response.json(
            {
              error: "not_found",
              message: "Route tidak ditemukan.",
            },
            { status: 404 },
          );
  } catch (error) {
    logWebEvent("web.request_failed", {
      error: error instanceof Error ? error.message : String(error),
      method: request.method,
      path: new URL(request.url).pathname,
    });
    response = buildErrorResponse(error);
  }

  applyWebResponseHeaders(request, response);
  await writeNodeResponse(nodeResponse, response);
};

export const startWebServer = (options: WebServerOptions) => {
  const server = http.createServer((request, response) => {
    void handleIncomingRequest(request, response, options);
  });

  server.listen(options.port, "0.0.0.0", () => {
    logWebEvent("web.server_started", {
      port: options.port,
      staticMode: options.staticMode,
    });
  });

  return server;
};
