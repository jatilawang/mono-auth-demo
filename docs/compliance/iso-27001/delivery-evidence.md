# Delivery Evidence

## CI baseline

The repository should produce repeatable delivery evidence from CI and pull requests.

| Evidence area             | Minimum proof                                                                  | Current repo source                                        |
| ------------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------- |
| Lint                      | Passing lint run on monorepo                                                   | `.github/workflows/ci.yml` quality job                     |
| Type safety               | Passing `check-types` run                                                      | `.github/workflows/ci.yml` quality job                     |
| Build integrity           | Successful production build                                                    | `.github/workflows/ci.yml` quality job                     |
| Auth integration          | End-to-end login and logout flow succeeds                                      | `scripts/e2e-auth-login.mjs`, `e2e-auth` job               |
| Dependency scanning       | High and critical advisories are surfaced                                      | `dependency-scan` job                                      |
| Container/config scanning | Runtime image and Compose files are scanned                                    | `image-scan` job                                           |
| Audit trail for sensitive ops | Persistent audit record exists for onboarding and review decisions          | `services/merchant-ops-svc/migrations/0003_audit_log.sql`, `services/merchant-ops-svc/src/merchant-ops.ts` |
| Anti-abuse controls       | Public write paths enforce request throttling and body size limits             | `apps/web/src/features/security/server/request-controls.ts`, `services/merchant-ops-svc/src/http.ts` |
| Browser/session hardening | Security headers, `no-store`, same-origin guard, and stricter cookie/session handling are active | `apps/web/src/middleware.ts`, `packages/identity-auth/src/server/session.ts`, `packages/identity-auth/src/server/config.ts` |
| Privacy change evidence   | Privacy-impacting changes reference PII inventory / retention / privacy review | `docs/compliance/privacy/*.md`, PR records                 |
| Infra approval trail      | PR captures change request, approval, rollback, and evidence for infra changes | PR template and CI approval-trail job                      |
| Auth/session retention    | Session expiry and purge behavior are configured and evidenced                 | `packages/identity-auth/src/server/session.ts`, PR records |

## Pull request evidence

- Link every production-impacting change to a ticket, issue, or approved change request.
- Capture rollback intent in the PR body before merge.
- Preserve approver identity in the PR review history or linked approval record.
- Link scan results, test runs, restore evidence, or retention evidence when the change affects auth, infra, or data handling.
- Link ADR references and implementation backlog entries when a change is executing a `Proposed` architecture/security decision.

## Gaps to close operationally

- Archive CI outputs according to retention policy.
- Export scan exceptions and remediation tickets into a durable system of record.
- Store restore test evidence and change approvals outside the ephemeral CI runtime.
- Store privacy review approvals, DSR cases, and controller/processor decisions outside the repository.
