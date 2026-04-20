#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

cd "$ROOT_DIR"

is_placeholder() {
  case "${1:-}" in
    *replace-this*|*dev-secret*)
      return 0
      ;;
    *)
      return 1
      ;;
  esac
}

set -a
source "$ROOT_DIR/.env.example"
if is_placeholder "${AUTH_SECRET:-}"; then
  AUTH_SECRET="local-production-auth-secret-1234567890abcd"
fi
if is_placeholder "${MERCHANT_OPS_SERVICE_AUTH_TOKEN:-}"; then
  MERCHANT_OPS_SERVICE_AUTH_TOKEN="local-production-merchant-ops-token-123456"
fi
export AUTH_SECRET
export MERCHANT_OPS_SERVICE_AUTH_TOKEN
set +a

exec "$@"
