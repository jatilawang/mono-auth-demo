# Privacy Change Review

Use this checklist before merging a change that affects personal data, auth/session behavior, logs, backups, support tooling, or external integrations.

## Trigger conditions

Run this review when a change does any of the following:

- adds or changes personal data fields
- changes registration, login, session, token, or profile flows
- introduces new logs, alerts, exports, backups, or support evidence containing identifiers
- adds a new third-party provider, SDK, registry, runtime, or processor
- changes retention, deletion, DSR, or incident handling behavior

## Review checklist

| Question | Yes / No | Evidence / link |
| --- | --- | --- |
| Is the processing purpose documented and still compatible with the existing scope? |  |  |
| Was the PII inventory updated if personal data fields or copies changed? |  |  |
| Was the controller / processor matrix reviewed if a supplier or operational role changed? |  |  |
| Does the change minimize personal data in browsers, logs, exports, and backups? |  |  |
| Does the change avoid trusting client-supplied identity for internal approvals, reviews, or privileged actions? |  |  |
| Are retention and deletion rules still correct for the new or changed data? |  |  |
| Are DSR search and fulfilment steps still feasible after the change? |  |  |
| Are privacy notice, contract, or lawful basis updates required outside this repo? |  |  |
| Were new risks added to the risk register or existing risks updated? |  |  |
| Did CI, e2e auth, and relevant scan evidence pass for the change? |  |  |
| Did privacy and system owners review the change when required? |  |  |

## Minimum outputs

- Linked pull request or change request
- Updated `pii-inventory.md` when applicable
- Updated `retention-and-deletion-standard.md` when applicable
- Updated risk register entry or explicit “no change” decision
- Named approver for privacy-impacting production changes
