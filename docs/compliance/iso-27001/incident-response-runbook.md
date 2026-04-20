# Incident Response Runbook

## Trigger examples

- Suspected credential exposure
- Unauthorized repository or admin access
- Malicious dependency or compromised build artifact
- Data corruption or loss in Postgres or Keycloak
- Service outage with suspected security cause
- Unauthorized disclosure, over-retention, or failed deletion of personal data

## Response flow

1. Triage the alert or report and assign an incident coordinator.
2. Preserve volatile evidence: logs, timestamps, deployment IDs, affected hosts, and relevant screenshots.
3. Contain the issue by isolating credentials, accounts, services, or deployments.
4. Assess impact on confidentiality, integrity, and availability.
5. Decide whether the event is also a privacy incident using `../privacy/privacy-incident-triage.md`.
6. Eradicate root cause and validate remediation.
7. Recover service through approved rollback or patched release.
8. Complete post-incident review with corrective actions and risk register updates.

## Immediate actions for common scenarios

### Credential exposure

- Revoke and rotate the affected secret.
- Search commit history, logs, and build outputs for reuse.
- Document scope of exposure and follow-on cleanup.

### Keycloak compromise

- Disable affected admin accounts or clients.
- Rotate admin credentials and sensitive realm secrets.
- Review audit logs, exported config, and token settings.

### Database corruption or loss

- Stop destructive activity.
- Assess latest known-good backup.
- Perform restore test before full recovery when time permits.

## Records to retain

- Detection time
- Report source
- Affected assets
- Affected data categories and estimated number of individuals if applicable
- Timeline of actions
- Decision log
- Recovery validation
- Lessons learned and preventive actions
