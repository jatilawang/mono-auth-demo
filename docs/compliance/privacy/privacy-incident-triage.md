# Privacy Incident Triage

## Decision rule

Treat an event as a privacy incident when it involves unauthorized access, disclosure, alteration, loss, or unavailability of personal data, even if the initial symptom appears to be a generic security issue.

## Triage questions

1. Did the event involve personal data or systems that store it?
2. Could an individual be identified from the affected data directly or in combination with other data?
3. Was the event limited to security control failure, or did it create privacy impact such as over-retention, wrongful disclosure, or missed deletion?
4. Are legal, contractual, or notification obligations potentially triggered?

## Routing

- Security-only event: follow `../iso-27001/incident-response-runbook.md` and note why privacy impact was excluded.
- Privacy-only event: coordinate privacy owner, system owner, and legal counsel or equivalent.
- Mixed event: run the security incident flow and add a privacy impact assessment in parallel.

## Required records

- Systems and data elements involved
- Number and type of affected individuals if known
- Containment actions
- Notification decision and approver
- Corrective actions and updates to the risk register
