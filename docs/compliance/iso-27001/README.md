# ISO/IEC 27001 and Privacy Governance

This folder contains governance artifacts intended to support an ISO/IEC 27001:2022-aligned ISMS for this repository and its surrounding delivery process, plus interfaces to the ISO/IEC 27701:2025-target privacy operating model in `docs/compliance/privacy/`.

## Important boundary

- ISO/IEC 27001 certification applies to an organization's information security management system (ISMS), not to a code repository in isolation.
- ISO/IEC 27701 applies to the privacy information management system (PIMS) layered on top of the ISMS and operating processes.
- This repository can contribute evidence, technical controls, and documented procedures within a defined audit scope.

## Suggested scope for this repo

- Application source code in `apps/*` and `packages/*`
- CI/CD and build pipeline for this repository
- Container images and Compose-managed runtime configuration
- Identity provider configuration for Keycloak
- Secrets handling, access control, logging, backup, and incident response related to this stack

## Artifacts in this folder

- `isms-scope.md`: proposed scope, assets, owners, and boundaries
- `risk-register.md`: initial risk register and treatment planning
- `statement-of-applicability.md`: working Statement of Applicability template
- `secure-development-standard.md`: SDLC baseline for this codebase
- `access-control-policy.md`: repository and environment access rules
- `incident-response-runbook.md`: incident lifecycle and evidence handling
- `infrastructure-hardening-standard.md`: infra baseline for TLS, secrets, backups, and observability
- `delivery-evidence.md`: CI, auth testing, scanning, and change approval evidence model

## Privacy artifacts

- `../privacy/README.md`: PIMS overview and document map
- `../privacy/pims-scope.md`: privacy scope, roles, and processing boundaries
- `../privacy/controller-processor-matrix.md`: working controller / processor role model
- `../privacy/data-classification-standard.md`: data handling classes and minimum controls
- `../privacy/pii-inventory.md`: inventory of personal data elements and processing points
- `../privacy/privacy-change-review.md`: privacy-by-design review checklist for changes
- `../privacy/retention-and-deletion-standard.md`: retention triggers, deletion rules, and evidence
- `../privacy/dsr-workflow.md`: data subject request intake and fulfilment workflow
- `../privacy/privacy-incident-triage.md`: decision model for security vs privacy incident handling
- `../privacy/privacy-evidence.md`: evidence register for target ISO/IEC 27701 readiness

## How to use this

1. Define the formal audit scope and asset owners.
2. Replace placeholders with named roles and systems.
3. Link each control to operating evidence such as tickets, logs, approvals, backups, and review records.
4. Review at least quarterly and after major architecture or supplier changes.
5. Review privacy artefacts together with the risk register whenever personal data use changes.

## Decision links

- Implemented trust-boundary hardening and auditability decisions: [ADR-0003](../../architecture/adr/0003-trust-boundary-hardening-for-public-writes-and-review-auditability.md)
- Proposed shared abuse-protection follow-up: [ADR-0004](../../architecture/adr/0004-centralized-abuse-protection-and-shared-rate-limiting.md)
- Proposed storage hardening follow-up: [ADR-0005](../../architecture/adr/0005-replace-file-based-session-and-prototype-store-persistence.md)
- Operational breakdown for proposed items: [implementation-backlog.md](../../architecture/implementation-backlog.md)
