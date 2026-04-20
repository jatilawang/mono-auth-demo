#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ARTIFACT_DIR="${1:-$ROOT_DIR/.artifacts/offline}"
IMAGE_ARCHIVE="${IMAGE_ARCHIVE:-$ARTIFACT_DIR/images/mono-offline-images.tar}"

if [ ! -f "$IMAGE_ARCHIVE" ]; then
  echo "Missing image archive: $IMAGE_ARCHIVE" >&2
  exit 1
fi

docker load -i "$IMAGE_ARCHIVE"
