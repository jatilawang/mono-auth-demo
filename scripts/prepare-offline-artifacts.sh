#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ARTIFACT_DIR="${1:-$ROOT_DIR/.artifacts/offline}"
IMAGES_DIR="$ARTIFACT_DIR/images"
STORE_DIR="$ARTIFACT_DIR/pnpm-store"
IMAGE_PREFIX="${OFFLINE_IMAGE_PREFIX:-mono-offline}"

mkdir -p "$IMAGES_DIR" "$STORE_DIR"

cd "$ROOT_DIR"

APP_IMAGES=(
  "$IMAGE_PREFIX/web:offline|web-runner"
  "$IMAGE_PREFIX/docs:offline|docs-runner"
  "$IMAGE_PREFIX/merchant-ops-svc:offline|merchant-ops-svc-runner"
  "$IMAGE_PREFIX/checkout-worker:offline|checkout-worker-runner"
)

PLATFORM_IMAGES=(
  "minio/minio:latest"
  "postgres:16-alpine"
  "quay.io/keycloak/keycloak:26.2"
  "rabbitmq:3-management-alpine"
  "registry:2"
  "temporalio/temporal:latest"
  "verdaccio/verdaccio:6"
)

pnpm fetch --frozen-lockfile --store-dir "$STORE_DIR"
tar -czf "$ARTIFACT_DIR/pnpm-store.tgz" -C "$STORE_DIR" .

for entry in "${APP_IMAGES[@]}"; do
  image_name="${entry%%|*}"
  target_name="${entry##*|}"
  docker build --target "$target_name" -t "$image_name" .
done

for image_name in "${PLATFORM_IMAGES[@]}"; do
  docker pull "$image_name"
done

ALL_IMAGES=()
for entry in "${APP_IMAGES[@]}"; do
  ALL_IMAGES+=("${entry%%|*}")
done
ALL_IMAGES+=("${PLATFORM_IMAGES[@]}")

docker save -o "$IMAGES_DIR/mono-offline-images.tar" "${ALL_IMAGES[@]}"

{
  printf "artifact_dir=%s\n" "$ARTIFACT_DIR"
  printf "pnpm_store_archive=%s\n" "$ARTIFACT_DIR/pnpm-store.tgz"
  printf "docker_image_archive=%s\n" "$IMAGES_DIR/mono-offline-images.tar"
  printf "image_prefix=%s\n" "$IMAGE_PREFIX"
  printf "images=\n"
  for image_name in "${ALL_IMAGES[@]}"; do
    printf "  - %s\n" "$image_name"
  done
} > "$ARTIFACT_DIR/manifest.txt"
