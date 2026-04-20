import { getSession } from "@repo/identity-auth/server";

import { createRequestContext } from "@/features/observability/server/http";
import { ensureSameOriginMutation } from "@/features/security/server/request-controls";
import {
  getObjectStorageUploadMaxBytes,
  isObjectStorageEnabled,
  listAllowedImageMimeTypes,
  uploadStoreManagementAsset,
  type AssetKind,
} from "@/features/store-management/server/object-storage";

export const runtime = "nodejs";

const assetKinds = new Set<AssetKind>(["product-image", "store-logo"]);

const isFileLike = (value: FormDataEntryValue | null): value is File =>
  typeof File !== "undefined" && value instanceof File;

export const POST = async (request: Request) => {
  const ctx = createRequestContext(request, "/api/my-store/assets");
  const session = await getSession(request);

  if (!session) {
    return ctx.json(
      { error: "unauthorized", message: "Silakan login untuk mengunggah aset." },
      { status: 401 },
      { auth: "missing_session" },
    );
  }

  const originResponse = ensureSameOriginMutation(request);

  if (originResponse) {
    return originResponse;
  }

  if (!isObjectStorageEnabled()) {
    return ctx.json(
      {
        error: "storage_unavailable",
        message: "Object storage belum aktif di runtime ini.",
      },
      { status: 503 },
      { error: "storage_unavailable" },
    );
  }

  const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";

  if (!contentType.includes("multipart/form-data")) {
    return ctx.json(
      {
        error: "unsupported_media_type",
        message: "Content-Type upload harus multipart/form-data.",
      },
      { status: 415 },
      { error: "unsupported_media_type" },
    );
  }

  const maxBytes = getObjectStorageUploadMaxBytes();
  const contentLength = Number(request.headers.get("content-length") ?? "");

  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    return ctx.json(
      {
        error: "payload_too_large",
        message: `Upload melebihi batas ${Math.round(maxBytes / (1024 * 1024))} MB.`,
      },
      { status: 413 },
      { error: "payload_too_large" },
    );
  }

  const formData = await request.formData();
  const file = formData.get("file");
  const rawKind = formData.get("kind");

  if (!isFileLike(file)) {
    return ctx.json(
      {
        error: "invalid_payload",
        message: "Field file wajib berisi gambar yang valid.",
      },
      { status: 400 },
      { error: "invalid_payload" },
    );
  }

  if (typeof rawKind !== "string" || !assetKinds.has(rawKind as AssetKind)) {
    return ctx.json(
      {
        error: "invalid_payload",
        message: "Jenis aset tidak dikenali.",
      },
      { status: 400 },
      { error: "invalid_payload" },
    );
  }

  try {
    const asset = await uploadStoreManagementAsset({
      file,
      kind: rawKind as AssetKind,
      ownerSub: session.user.sub,
    });

    return ctx.json(
      {
        asset,
        message: "Aset berhasil diunggah ke MinIO.",
      },
      { status: 201 },
      { auth: "session_present" },
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Upload aset ke MinIO gagal.";
    const status =
      message.includes("melebihi batas")
        ? 413
        : message.includes("File harus berupa")
          ? 400
          : 502;

    return ctx.json(
      {
        acceptedTypes: listAllowedImageMimeTypes(),
        error: "upload_failed",
        message,
      },
      { status },
      { error: "upload_failed" },
    );
  }
};
