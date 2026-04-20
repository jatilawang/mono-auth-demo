# Access Control Policy

## Objective

Access to code, pipelines, infrastructure, and identity systems must follow least privilege and be reviewed regularly.

## Rules

- Use named accounts only. Shared admin credentials are not permitted outside a documented break-glass procedure.
- Enforce MFA for source control, CI/CD, cloud, and identity administration.
- Grant production access only to roles with operational need.
- Separate developer, reviewer, and production operator permissions where practical.
- Review repository, runtime, database, and Keycloak admin access at least quarterly.
- Remove or reduce access immediately after role change, termination, or contractor offboarding.
- Record emergency access with reason, approver, start time, and end time.

## Minimum access matrix

| System | Access type | Default role | Approval required |
| --- | --- | --- | --- |
| Git repository | Read/write | Engineering | Team lead or repo owner |
| CI/CD | Maintainer | Platform / release owner | Security or platform owner |
| Production runtime | Deploy / exec | Restricted ops role | Change approver |
| Postgres | Admin | DBA or platform owner | Security or system owner |
| Keycloak admin | Admin | Identity owner | Security owner |

## Evidence

- Access review report
- Joiner/mover/leaver records
- MFA enforcement screenshots or policy exports
