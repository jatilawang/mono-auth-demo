# ISMS Scope

## Scope statement

The in-scope system is the monorepo, supporting build pipeline, containerized runtime, identity integration, and operational procedures used to develop, deploy, and maintain the `web` and `docs` applications and supporting `postgres` and `keycloak` services.

The privacy scope for the same delivery boundary is documented in `../privacy/pims-scope.md` and should be reviewed alongside this ISMS scope.

## In-scope assets

- Source code under `apps/*`, `packages/*`, and root infrastructure files
- Build and dependency manifests: `package.json`, `pnpm-lock.yaml`, `turbo.json`
- Container build and runtime files: `Dockerfile`, `docker-compose*.yml`
- Application configuration and secrets injection process
- Identity and access settings for Keycloak and repository maintainers
- Backups for Postgres and exported identity configuration
- Operational logs, deployment records, and incident tickets
- Personal data inventories, retention schedules, and DSR case records for in-scope systems

## Out-of-scope items unless explicitly adopted

- End-user devices not managed by the organization
- Third-party SaaS outside the defined supplier inventory
- Corporate-wide HR, finance, and physical security processes not tied to this delivery scope

## Roles and owners

- ISMS owner: `TBD`
- Technical system owner: `TBD`
- Security owner: `TBD`
- Privacy owner / DPO equivalent: `TBD`
- Backup owner: `TBD`
- Incident coordinator: `TBD`

## Trust boundaries

- Developer workstations to source control
- Source control to CI/CD platform
- CI/CD to image registry and runtime environment
- Runtime environment to Postgres
- Runtime environment to Keycloak

## Required evidence

- Access review records
- Change approval or peer review records
- Dependency and vulnerability review records
- Backup and restore test records
- Incident tickets and post-incident reviews
- Environment configuration baselines
- DSR records, retention/deletion evidence, and privacy incident assessments
