# Privacy Governance

This folder contains the PIMS-oriented artefacts for a target compliance baseline aligned to ISO/IEC 27701:2025.

The repository is not itself a certification boundary, but it can contribute privacy design records, operating procedures, and delivery evidence for the systems it builds and deploys.

## Artifacts

- `pims-scope.md`: privacy scope, roles, and processing boundaries
- `controller-processor-matrix.md`: working role model for controller, processor, and supplier decisions
- `data-classification-standard.md`: classification levels and handling rules
- `pii-inventory.md`: inventory of personal data elements in scope
- `privacy-change-review.md`: checklist for privacy-impacting changes before merge or release
- `retention-and-deletion-standard.md`: retention triggers, deletion rules, and evidence
- `dsr-workflow.md`: intake and fulfilment workflow for data subject requests
- `privacy-incident-triage.md`: privacy-vs-security incident assessment model
- `privacy-evidence.md`: evidence register for target ISO/IEC 27701 readiness

## Operating rule

Review this folder whenever:

- personal data fields are added or changed
- auth, logging, or backup behavior changes
- supplier / processor roles change
- retention obligations or deletion tooling changes
- incident handling procedures are updated

## Decision links

- Implemented reviewer identity and public-write hardening: [ADR-0003](../../architecture/adr/0003-trust-boundary-hardening-for-public-writes-and-review-auditability.md)
- Proposed replacement of file-based session and prototype store persistence: [ADR-0005](../../architecture/adr/0005-replace-file-based-session-and-prototype-store-persistence.md)
- Follow-up backlog with retention, migration, and platform workstreams: [implementation-backlog.md](../../architecture/implementation-backlog.md)
