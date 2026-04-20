#!/usr/bin/env bash

set -euo pipefail

ORG="${ORG:-jatilawang}"
REPO="${REPO:-mono-auth-demo}"
BRANCH="${BRANCH:-main}"

require_auth() {
  if ! gh auth status >/dev/null 2>&1; then
    echo "GitHub CLI is not authenticated. Run 'gh auth login -h github.com' and retry." >&2
    exit 1
  fi
}

detect_support() {
  local output
  if output="$(gh api "repos/$ORG/$REPO/branches/$BRANCH/protection" 2>&1)"; then
    return 0
  fi

  if grep -q "Branch not protected" <<<"$output"; then
    return 0
  fi

  if grep -q "Upgrade to GitHub Pro or make this repository public" <<<"$output"; then
    cat >&2 <<EOF
Branch protection is not available for $ORG/$REPO in its current state.
GitHub returned:
$output

Options:
  1. Upgrade the organization plan for private repository protection support.
  2. Change the repository visibility to public, then rerun this script.
EOF
    exit 2
  fi

  echo "$output" >&2
  exit 1
}

require_auth
detect_support

gh api --method PUT \
  -H "Accept: application/vnd.github+json" \
  "repos/$ORG/$REPO/branches/$BRANCH/protection" \
  --input - <<'JSON'
{
  "required_status_checks": {
    "strict": true,
    "contexts": [
      "boundary-trail",
      "approval-trail",
      "quality",
      "merchant-ops-service",
      "checkout-worker-runtime",
      "e2e-auth",
      "dependency-scan",
      "image-scan"
    ]
  },
  "enforce_admins": true,
  "required_pull_request_reviews": {
    "dismiss_stale_reviews": true,
    "require_code_owner_reviews": true,
    "required_approving_review_count": 1,
    "require_last_push_approval": false
  },
  "restrictions": null,
  "required_linear_history": true,
  "allow_force_pushes": false,
  "allow_deletions": false,
  "block_creations": false,
  "required_conversation_resolution": true,
  "lock_branch": false,
  "allow_fork_syncing": true
}
JSON

echo "Branch protection applied to $ORG/$REPO:$BRANCH"
