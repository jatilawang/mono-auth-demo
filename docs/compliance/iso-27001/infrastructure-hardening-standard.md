# Infrastructure Hardening Standard

## Objective

Define the minimum runtime and platform controls for environments that host this stack.

## Baseline controls

- Public endpoints for `APP_URL` and `KEYCLOAK_PUBLIC_URL` must use TLS in production and must not rely on mixed-protocol aliases for the same hostname.
- Keycloak hostname settings must be explicit and reviewed before release. `KC_HOSTNAME_STRICT` must be enabled in production unless a documented exception is approved.
- Secrets must come from an approved secrets manager or platform secret store, not static files checked into the repository.
- Postgres and Keycloak state must have a documented backup schedule, retention policy, and restore owner.
- Backup and restore must be tested on a defined cadence and recorded as evidence.
- Application, identity, and infrastructure logs must be centralized, retained, and covered by alerting thresholds for auth failures, admin changes, crash loops, and scan findings.

## Delivery expectations

- Changes to `Dockerfile`, `docker-compose*.yml`, `infra/**`, and CI workflows require peer review and an approval trail in the pull request.
- Container and configuration scanning must fail the pipeline on high or critical findings unless there is a recorded exception.
- Runtime hardening reviews must confirm hostname values, TLS termination path, secret sources, backup jobs, restore evidence, and alert routing.

## Evidence

- Approved PR with rollback plan
- Secret manager configuration record
- Backup job output and restore test record
- Alert definitions and notification routing
- Container and config scan reports
