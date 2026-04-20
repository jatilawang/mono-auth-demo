# Secure Development Standard

## Purpose

Define the minimum secure development practices for this monorepo and its delivery workflow.

## Minimum requirements

- All changes to `apps/*`, `packages/*`, `Dockerfile`, and `docker-compose*.yml` require peer review.
- Production changes must be traceable to a ticket, issue, or approved change request.
- Secrets must not be committed to the repository. Use environment injection or an approved secret manager.
- Production credentials must be unique, strong, and rotated on exposure or role change.
- Dependency changes must be locked and reviewed for advisories and maintenance status.
- Critical vulnerabilities must be triaged immediately and remediated within the organization's defined SLA.
- Build artifacts must be reproducible from version-controlled sources.
- Container images must run as non-root where practical and avoid unnecessary packages.
- Security-relevant configuration changes must be documented in the change record.
- Browser-facing auth flows must verify OIDC tokens server-side, use PKCE, and avoid storing bearer tokens in browser cookies or local storage.
- Session lifetime, logout invalidation, and cookie flags must be reviewed when auth behavior changes.

## Repository-specific controls

- Keep route files thin and push behavior into feature modules to reduce hidden logic in entrypoints.
- Centralize app metadata and environment-safe constants under `src/config`.
- Review `docker-compose.prod.yml` for secret and hostname changes before release.
- Treat Keycloak realm configuration and database exports as sensitive operational assets.
- Route infrastructure changes through a PR template that captures change request, approval record, rollback plan, and evidence links.
- Use CI as delivery evidence: `lint`, `check-types`, `build`, auth e2e, dependency scanning, and container/config scanning.

## Release checklist

- Code reviewed
- Dependencies reviewed
- Environment variables reviewed
- TLS and hostname settings reviewed
- Secrets manager path confirmed
- Backup/rollback path confirmed
- Post-release validation completed

## Evidence examples

- Pull requests and reviewer approvals
- CI logs and test results
- Dependency review tickets
- Release checklist records
