import { randomUUID } from "node:crypto";
import path from "node:path";
import { Readable } from "node:stream";

import { Client } from "minio";

type AssetKind = "product-image" | "store-logo";

type ObjectStorageConfig = {
  accessKey: string;
  bucket: string;
  enabled: boolean;
  endpoint: string;
  port: number;
  secretKey: string;
  uploadMaxBytes: number;
  useSSL: boolean;
};

type StoredAsset = {
  body: ReadableStream;
  contentLength?: number;
  contentType?: string;
  etag?: string;
  lastModified?: Date;
};

const MINIO_GLOBALS_KEY = "__monoMinioObjectStorage";

const ALLOWED_IMAGE_TYPES = new Map<string, string>([
  ["image/avif", "avif"],
  ["image/gif", "gif"],
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

const getPositiveNumberEnv = (name: string, fallback: number) => {
  const rawValue = process.env[name];

  if (!rawValue) {
    return fallback;
  }

  const parsed = Number(rawValue);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const getBooleanEnv = (name: string, fallback: boolean) => {
  const rawValue = process.env[name];

  if (!rawValue) {
    return fallback;
  }

  if (rawValue === "true") {
    return true;
  }

  if (rawValue === "false") {
    return false;
  }

  return fallback;
};

let cachedConfig: ObjectStorageConfig | undefined;

const getObjectStorageConfig = (): ObjectStorageConfig => {
  cachedConfig ??= {
    accessKey: process.env.MINIO_ACCESS_KEY?.trim() || "minioadmin",
    bucket: process.env.MINIO_BUCKET?.trim() || "mono-storefront-assets",
    enabled: getBooleanEnv("MINIO_ENABLED", true),
    endpoint: process.env.MINIO_ENDPOINT?.trim() || "127.0.0.1",
    port: getPositiveNumberEnv("MINIO_PORT", 9000),
    secretKey: process.env.MINIO_SECRET_KEY?.trim() || "minioadmin",
    uploadMaxBytes: getPositiveNumberEnv("WEB_UPLOAD_MAX_BYTES", 5 * 1024 * 1024),
    useSSL: getBooleanEnv("MINIO_USE_SSL", false),
  };

  return cachedConfig;
};

const getGlobalState = () => {
  const globalScope = globalThis as typeof globalThis & {
    [MINIO_GLOBALS_KEY]?: {
      client?: Client;
      ensureBucketPromise?: Promise<void>;
    };
  };

  if (!globalScope[MINIO_GLOBALS_KEY]) {
    globalScope[MINIO_GLOBALS_KEY] = {};
  }

  return globalScope[MINIO_GLOBALS_KEY]!;
};

const getClient = () => {
  const config = getObjectStorageConfig();

  if (!config.enabled) {
    throw new Error("MinIO object storage is disabled.");
  }

  const state = getGlobalState();

  if (!state.client) {
    state.client = new Client({
      accessKey: config.accessKey,
      endPoint: config.endpoint,
      port: config.port,
      secretKey: config.secretKey,
      useSSL: config.useSSL,
    });
  }

  return state.client;
};

const isMinioErrorCode = (error: unknown, code: string) =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error as { code?: string }).code === code;

const ensureBucket = async () => {
  const config = getObjectStorageConfig();

  if (!config.enabled) {
    throw new Error("MinIO object storage is disabled.");
  }

  const state = getGlobalState();

  if (!state.ensureBucketPromise) {
    const client = getClient();
    state.ensureBucketPromise = (async () => {
      const exists = await client.bucketExists(config.bucket);

      if (!exists) {
        try {
          await client.makeBucket(config.bucket, "us-east-1");
        } catch (error) {
          if (
            !isMinioErrorCode(error, "BucketAlreadyExists") &&
            !isMinioErrorCode(error, "BucketAlreadyOwnedByYou")
          ) {
            throw error;
          }
        }
      }
    })().catch((error) => {
      state.ensureBucketPromise = undefined;
      throw error;
    });
  }

  await state.ensureBucketPromise;
};

const sanitizePathSegment = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "asset";

const getExtensionForFile = (file: File) => {
  const fromMime = ALLOWED_IMAGE_TYPES.get(file.type);

  if (fromMime) {
    return fromMime;
  }

  const fileExtension = path.extname(file.name).replace(/^\./, "").toLowerCase();

  return fileExtension || "bin";
};

const buildAssetKey = (ownerSub: string, kind: AssetKind, file: File) => {
  const datePrefix = new Date().toISOString().slice(0, 10);
  const extension = getExtensionForFile(file);

  return [
    "storefront",
    sanitizePathSegment(ownerSub),
    kind,
    datePrefix,
    `${randomUUID()}.${extension}`,
  ].join("/");
};

const buildAssetUrl = (key: string) =>
  `/api/assets/${key.split("/").map(encodeURIComponent).join("/")}`;

export const getObjectStorageUploadMaxBytes = () =>
  getObjectStorageConfig().uploadMaxBytes;

export const isObjectStorageEnabled = () => getObjectStorageConfig().enabled;

export const listAllowedImageMimeTypes = () => [...ALLOWED_IMAGE_TYPES.keys()];

export const uploadStoreManagementAsset = async ({
  file,
  kind,
  ownerSub,
}: {
  file: File;
  kind: AssetKind;
  ownerSub: string;
}) => {
  const config = getObjectStorageConfig();

  if (!config.enabled) {
    throw new Error("Upload aset MinIO sedang nonaktif.");
  }

  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error("File harus berupa JPG, PNG, WEBP, GIF, atau AVIF.");
  }

  if (file.size <= 0) {
    throw new Error("File gambar kosong.");
  }

  if (file.size > config.uploadMaxBytes) {
    throw new Error(
      `File melebihi batas ${Math.round(config.uploadMaxBytes / (1024 * 1024))} MB.`,
    );
  }

  await ensureBucket();

  const key = buildAssetKey(ownerSub, kind, file);
  const client = getClient();
  const body = Buffer.from(await file.arrayBuffer());

  await client.putObject(config.bucket, key, body, body.byteLength, {
    "Cache-Control": "public, max-age=31536000, immutable",
    "Content-Type": file.type,
  });

  return {
    contentType: file.type,
    key,
    size: file.size,
    url: buildAssetUrl(key),
  };
};

export const readStoredAsset = async (key: string): Promise<StoredAsset | null> => {
  const config = getObjectStorageConfig();

  if (!config.enabled) {
    return null;
  }

  await ensureBucket();

  const client = getClient();
  const normalizedKey = key
    .split("/")
    .map((segment) => segment.trim())
    .filter(Boolean)
    .join("/");

  if (!normalizedKey) {
    return null;
  }

  try {
    const [metadata, objectStream] = await Promise.all([
      client.statObject(config.bucket, normalizedKey),
      client.getObject(config.bucket, normalizedKey),
    ]);

    return {
      body: Readable.toWeb(objectStream as Readable) as ReadableStream,
      contentLength:
        typeof metadata.size === "number" ? metadata.size : undefined,
      contentType:
        typeof metadata.metaData?.["content-type"] === "string"
          ? metadata.metaData["content-type"]
          : undefined,
      etag: typeof metadata.etag === "string" ? metadata.etag : undefined,
      lastModified:
        metadata.lastModified instanceof Date
          ? metadata.lastModified
          : undefined,
    };
  } catch (error) {
    if (
      isMinioErrorCode(error, "NoSuchKey") ||
      isMinioErrorCode(error, "NotFound") ||
      isMinioErrorCode(error, "NoSuchObject")
    ) {
      return null;
    }

    throw error;
  }
};

export type { AssetKind };
