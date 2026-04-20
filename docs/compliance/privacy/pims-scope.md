# PIMS Scope

## Scope statement

The privacy scope covers personal data processed by the `web` application, Keycloak identity flows, supporting Postgres storage, operational logs, backups, and support workflows required to run the stack.

## In-scope processing activities

- User registration and authentication through Keycloak
- Session establishment and display of profile attributes in the `web` app
- Operational logging, alerting, and troubleshooting for auth and platform events
- Backup, restore, and incident handling activities that may contain personal data
- Fulfilment of data subject requests related to account, profile, and audit data

## Core roles

- Privacy owner / DPO equivalent: `TBD`
- System owner: `TBD`
- Security owner: `TBD`
- Engineering owner: `TBD`
- Support / DSR coordinator: `TBD`

## Boundaries and assumptions

- Third-party processors, hosting platforms, and registries must be tracked in the supplier inventory.
- Backups and exported realm configurations are in scope when they contain personal data.
- Development-only sample data must not be promoted into production support workflows.
