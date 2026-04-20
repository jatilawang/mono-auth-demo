#!/usr/bin/env bash

set -euo pipefail

ORG="${ORG:-jatilawang}"
REPO="${REPO:-mono-auth-demo}"
REPO_DESCRIPTION="${REPO_DESCRIPTION:-Marketplace monorepo with web, identity auth, merchant ops, and checkout orchestration.}"
REPO_VISIBILITY="${REPO_VISIBILITY:-private}"

if [[ "$REPO_VISIBILITY" != "private" && "$REPO_VISIBILITY" != "public" ]]; then
  echo "REPO_VISIBILITY must be 'private' or 'public'" >&2
  exit 1
fi

require_auth() {
  if ! gh auth status >/dev/null 2>&1; then
    echo "GitHub CLI is not authenticated. Run 'gh auth login -h github.com' and retry." >&2
    exit 1
  fi
}

repo_exists() {
  gh api "repos/$ORG/$REPO" >/dev/null 2>&1
}

ensure_repo() {
  if repo_exists; then
    echo "Repository already exists: $ORG/$REPO"
    return
  fi

  if [[ "$REPO_VISIBILITY" == "private" ]]; then
    gh api --method POST "orgs/$ORG/repos" \
      -f name="$REPO" \
      -F private=true \
      -f description="$REPO_DESCRIPTION" \
      >/dev/null
  else
    gh api --method POST "orgs/$ORG/repos" \
      -f name="$REPO" \
      -F private=false \
      -f description="$REPO_DESCRIPTION" \
      >/dev/null
  fi

  echo "Created repository: $ORG/$REPO"
}

team_id() {
  local slug="$1"
  gh api "orgs/$ORG/teams/$slug" --jq '.id'
}

team_exists() {
  local slug="$1"
  gh api "orgs/$ORG/teams/$slug" >/dev/null 2>&1
}

ensure_team() {
  local name="$1"
  local slug="$2"
  local description="$3"
  local parent_slug="${4:-}"

  if team_exists "$slug"; then
    echo "Team already exists: $ORG/$slug"
    return
  fi

  if [[ -n "$parent_slug" ]]; then
    local parent_id
    parent_id="$(team_id "$parent_slug")"
    gh api --method POST "orgs/$ORG/teams" \
      -f name="$name" \
      -f description="$description" \
      -f privacy="closed" \
      -F parent_team_id="$parent_id" \
      >/dev/null
  else
    gh api --method POST "orgs/$ORG/teams" \
      -f name="$name" \
      -f description="$description" \
      -f privacy="closed" \
      >/dev/null
  fi

  echo "Created team: $ORG/$slug"
}

grant_repo_access() {
  local team_slug="$1"
  local permission="$2"

  gh api --method PUT "orgs/$ORG/teams/$team_slug/repos/$ORG/$REPO" \
    -f permission="$permission" \
    >/dev/null

  echo "Granted $permission on $ORG/$REPO to $ORG/$team_slug"
}

require_auth
ensure_repo

ensure_team "stream-aligned" "stream-aligned" "Parent team for stream-aligned product teams."
ensure_team "complicated-subsystem" "complicated-subsystem" "Parent team for specialist subsystem teams."
ensure_team "platform" "platform" "Parent team for internal platform ownership."
ensure_team "enabling" "enabling" "Parent team for enabling teams."

ensure_team "Customer Experience" "customer-experience" "Owns buyer and seller journeys in the web channel." "stream-aligned"
ensure_team "Merchant Operations" "merchant-operations" "Owns merchant onboarding policy, category governance, and reviewer workflow." "stream-aligned"
ensure_team "Checkout Orders" "checkout-orders" "Owns checkout orchestration and order lifecycle." "stream-aligned"
ensure_team "Identity Platform" "identity-platform" "Owns OIDC, PKCE, callback handling, session lifecycle, and Keycloak boundary." "complicated-subsystem"
ensure_team "Platform Engineering" "platform-engineering" "Owns CI, Docker, workspace tooling, and repository guardrails." "platform"
ensure_team "Trust Compliance" "trust-compliance" "Enabling team for security, privacy, and evidence workflows." "enabling"
ensure_team "Shared UI" "shared-ui" "Enabling team for reusable UI primitives and docs shell consistency." "enabling"

grant_repo_access "customer-experience" "maintain"
grant_repo_access "merchant-operations" "maintain"
grant_repo_access "checkout-orders" "maintain"
grant_repo_access "identity-platform" "maintain"
grant_repo_access "platform-engineering" "admin"
grant_repo_access "trust-compliance" "push"
grant_repo_access "shared-ui" "push"

echo "GitHub bootstrap complete for $ORG/$REPO"
