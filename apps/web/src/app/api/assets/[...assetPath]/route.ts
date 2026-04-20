import { createRequestContext } from "@/features/observability/server/http";
import { readStoredAsset } from "@/features/store-management/server/object-storage";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{
    assetPath: string[];
  }>;
};

export const GET = async (request: Request, context: RouteContext) => {
  const ctx = createRequestContext(request, "/api/assets/[...assetPath]");
  const { assetPath } = await context.params;
  const key = assetPath.map((segment) => decodeURIComponent(segment)).join("/");

  if (!key) {
    return ctx.json(
      {
        error: "not_found",
        message: "Aset tidak ditemukan.",
      },
      { status: 404 },
      { error: "not_found" },
    );
  }

  const asset = await readStoredAsset(key);

  if (!asset) {
    return ctx.json(
      {
        error: "not_found",
        message: "Aset tidak ditemukan.",
      },
      { status: 404 },
      { error: "not_found" },
    );
  }

  const headers = new Headers({
    "cache-control": "public, max-age=31536000, immutable",
    "content-type": asset.contentType ?? "application/octet-stream",
  });

  if (asset.contentLength !== undefined) {
    headers.set("content-length", String(asset.contentLength));
  }

  if (asset.etag) {
    headers.set("etag", asset.etag);
  }

  if (asset.lastModified) {
    headers.set("last-modified", asset.lastModified.toUTCString());
  }

  return new Response(asset.body, {
    headers,
    status: 200,
  });
};
