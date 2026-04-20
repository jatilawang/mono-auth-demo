# Controller / Processor Matrix

This working matrix documents the likely privacy roles for the systems in this repository. Replace `TBD` with named legal entities and approved role owners before relying on it as audit evidence.

## Role model

- Controller: decides why and how personal data is processed.
- Processor: processes personal data on behalf of a controller.
- Sub-processor / supplier: third-party service used by a processor or controller.

## Current working matrix

| Processing activity | Primary systems | Likely role in scope | Notes / required clarification | Owner |
| --- | --- | --- | --- | --- |
| User registration and authentication | `web`, Keycloak, Postgres | Usually controller or joint-controller activity by the service operator | Confirm which legal entity owns the customer account relationship and auth purpose. | TBD |
| Identity hosting and token issuance | Keycloak runtime, backup/export workflow | Usually processor-operated platform component, unless the same entity is controller | Confirm whether identity platform is operated internally or by a separate provider. | TBD |
| Application session handling | `web` BFF session store | Processor-style operational handling under the same service purpose | Session IDs are opaque in browser; server-side session store still contains profile attributes and token material. | TBD |
| Security logging and monitoring | app logs, Keycloak logs, alerting, incident records | Controller or processor depending on operating model | Confirm lawful basis and retention for security telemetry containing identifiers. | TBD |
| Support, incident, and DSR handling | ticketing, evidence exports, audit records | Usually controller-led accountability activity | Ensure support tools are listed in supplier inventory and retention schedule. | TBD |
| Backups and restore testing | backup storage, restore evidence | Processor or controller operational safeguard | Backups may contain user profile and auth event data. | TBD |

## Required decisions before claiming ISO/IEC 27701 readiness

- Identify the legal entity that acts as controller for end-user account data.
- Confirm whether infrastructure and identity operators act under the same entity or under processor agreements.
- Record supplier and sub-processor relationships for hosting, logging, registry, and ticketing platforms.
- Link this matrix to privacy notice content, contracts, and retention policy.
