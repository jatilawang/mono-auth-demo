# PII Inventory

| Data element                  | System / location                                           | Purpose                                | Source                                  | Retention reference                  | Owner |
| ----------------------------- | ----------------------------------------------------------- | -------------------------------------- | --------------------------------------- | ------------------------------------ | ----- |
| Email address                 | Keycloak user record, app session profile, support evidence | Identity, login, account communication | User registration or admin provisioning | `retention-and-deletion-standard.md` | TBD   |
| Username / preferred username | Keycloak user record, app session profile                   | Authentication and account display     | User registration                       | `retention-and-deletion-standard.md` | TBD   |
| Subject identifier (`sub`)    | ID token, session record, logs or incident evidence         | Stable identity correlation            | Keycloak token issuance                 | `retention-and-deletion-standard.md` | TBD   |
| Name fields                   | Keycloak user record, app session profile                   | User display and support               | User registration or admin update       | `retention-and-deletion-standard.md` | TBD   |
| Auth event metadata           | Keycloak logs, app logs, alerts                             | Security monitoring and investigations | Runtime events                          | `retention-and-deletion-standard.md` | TBD   |
| Backup and export copies      | Postgres backup, realm export, incident evidence            | Recovery and investigation             | Operational process                     | `retention-and-deletion-standard.md` | TBD   |

## Maintenance rules

- Update this inventory before merging changes that add, duplicate, or repurpose personal data.
- Include downstream logs, backups, and support artifacts when assessing new data uses.
