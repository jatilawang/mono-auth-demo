# Statement of Applicability

This working SoA maps the current repo and operating model to major control themes that should be implemented and evidenced.

| Control theme                    | Applicable | Why it applies here                                                                  | Current state | Evidence to collect                                               |
| -------------------------------- | ---------- | ------------------------------------------------------------------------------------ | ------------- | ----------------------------------------------------------------- |
| Access control                   | Yes        | Repo, CI/CD, runtime, database, and Keycloak all require controlled access.          | Partial       | Access matrix, review logs, MFA records                           |
| Asset inventory                  | Yes        | Code, images, configs, databases, and exported identity settings are in scope.       | Partial       | Asset register, ownership list                                    |
| Configuration management         | Yes        | Docker, Compose, and app config directly affect security posture.                    | Partial with production secret/SSL validation | Baselines, pull requests, approved changes                        |
| Secure development               | Yes        | The repo builds customer-facing software and shared packages.                        | Partial with body limits, same-origin checks, and server-derived reviewer identity | Review records, test records, dependency checks                   |
| Vulnerability management         | Yes        | Dependencies and container images require timely patching.                           | Partial       | Scan reports, remediation tickets, exceptions                     |
| Logging and monitoring           | Yes        | Security events need detection and investigation support.                            | Partial with request IDs, structured logs, and Merchant Ops audit events | Log retention config, alert rules, review evidence                |
| Backup and recovery              | Yes        | Postgres and Keycloak state require recovery capability.                             | Partial       | Backup jobs, restore tests, retention settings                    |
| Incident management              | Yes        | Security events must be triaged, contained, and learned from.                        | Partial       | Runbooks, tickets, postmortems                                    |
| Privacy information management   | Yes        | The stack processes registration, profile, and operational data tied to individuals. | Partial       | PII inventory, DSR cases, retention schedule, privacy risk review |
| Controller / processor governance | Yes       | ISO/IEC 27701 requires clarity over organizational privacy roles and supplier boundaries. | Partial     | Controller / processor matrix, contracts, supplier inventory       |
| Privacy by design and change review | Yes     | Product and infra changes can alter purposes, copies, or exposure of personal data. | Partial       | Privacy change review, PR approvals, design records                |
| Retention and deletion           | Yes        | Auth records, logs, and backups require explicit disposal rules.                     | Partial       | Retention matrix, deletion evidence, backup expiry config         |
| Data subject rights handling     | Yes        | Access, correction, deletion, and objection requests require repeatable handling.    | Partial       | Intake log, verification record, fulfilment checklist             |
| Supplier management              | Yes        | Container registries, package registries, and hosting providers affect risk.         | Partial       | Supplier inventory, review outcomes                               |
| Cryptography and secret handling | Yes        | Credentials and tokens protect system access.                                        | Partial with encrypted session store and production secret discipline checks | Secret storage procedure, rotation records                        |
| Physical security                | Maybe      | Only if the scoped hosting and device estate are controlled by the organization.     | TBD           | Hosting/provider assurance, device controls                       |

## Notes

- This file is intentionally a working template, not a certification claim.
- Mark a control theme as not applicable only with written justification and scope owner approval.
- Review this SoA together with `../privacy/README.md` when the target baseline includes ISO/IEC 27701:2025 controls.
