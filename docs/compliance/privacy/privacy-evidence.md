# Privacy Evidence Register

This file defines the minimum delivery and operational evidence expected for a target ISO/IEC 27701-aligned PIMS around this repository.

| Evidence area                        | Minimum proof                                                              | Current repo source                                                                  | External system still required                |
| ------------------------------------ | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | --------------------------------------------- |
| Privacy scope and roles              | Approved PIMS scope and role owners                                        | `pims-scope.md`                                                                      | Named owners, approvals                       |
| Controller / processor determination | Recorded role decision for each in-scope processing activity               | `controller-processor-matrix.md`                                                     | Contracts, supplier inventory                 |
| Personal data inventory              | Maintained inventory of identifiers, sources, and copies                   | `pii-inventory.md`                                                                   | Data store exports, schema references         |
| Privacy-by-design review             | Completed checklist for privacy-impacting changes                          | `privacy-change-review.md`                                                           | PR template, approval trail                   |
| Retention and deletion               | Implemented retention schedule and evidence of deletion capability         | `retention-and-deletion-standard.md`, `packages/identity-auth/src/server/session.ts` | Ticketing, backup platform, purge job records |
| DSR fulfilment                       | Repeatable request workflow and sample completion evidence                 | `dsr-workflow.md`                                                                    | Case management system, requester records     |
| Privacy incident handling            | Triage method and decision records                                         | `privacy-incident-triage.md`                                                         | Incident platform, legal decision records     |
| Session minimization                 | Browser stores opaque session ID only; session payload remains server-side | `packages/identity-auth/src/server/session.ts`, `scripts/e2e-auth-login.mjs`         | Runtime config evidence                       |
| Reviewer identity integrity          | Internal reviewer identity is derived from server-side session, not client input | `apps/web/src/app/api/merchant-category-suggestions/[suggestionId]/review/route.ts`, `services/merchant-ops-svc/src/http.ts` | Access review, HR/IAM evidence                |
| Pseudonymized public audit trail     | Public requester audit trail avoids storing direct email addresses in audit event actor fields | `services/merchant-ops-svc/src/merchant-ops.ts`, `services/merchant-ops-svc/migrations/0003_audit_log.sql` | Retention policy, audit access records        |
| Delivery verification                | CI shows auth flow, builds, and scans passing                              | `.github/workflows/ci.yml`                                                           | CI retention/export policy                    |

## Operating notes

- Repo documents are supporting evidence, not complete legal or compliance evidence by themselves.
- Keep links from privacy evidence to security evidence in `../iso-27001/delivery-evidence.md`.
- Archive approvals, DSR cases, incident records, and supplier reviews in durable systems outside ephemeral CI logs.
- File-store session purge is now implemented in-repo for the demo stack, but centralized retention evidence and restore evidence still need external operational systems.
- Public anti-abuse throttles in this repo masih single-instance in-memory; enforcement lintas replica tetap membutuhkan platform control di luar repository.
