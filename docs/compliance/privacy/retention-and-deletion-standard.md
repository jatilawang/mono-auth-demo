# Retention and Deletion Standard

| Data set                     | Primary system                | Retention trigger                  | Target retention                                                                                                                                        | Deletion method                                               | Evidence                                                |
| ---------------------------- | ----------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------- |
| User account profile         | Keycloak / Postgres           | Account active or contractual need | Define by service policy                                                                                                                                | Account delete or anonymize workflow                          | Ticket, admin export, DB evidence                       |
| App session records          | Server-side session store     | Session expiry or logout           | 15 minutes by default via `AUTH_SESSION_MAX_AGE_SECONDS=900`; expired file purge at least every 5 minutes via `AUTH_SESSION_PURGE_INTERVAL_SECONDS=300` | Automatic expiry, proactive purge sweep, and delete on logout | Session config, auth test results, runtime job evidence |
| Auth logs and alerts         | Central logging platform      | Event creation                     | Define by security/privacy policy                                                                                                                       | Log retention expiration or purge job                         | Log platform config                                     |
| Backups and exported configs | Backup store / secure archive | Backup job completion              | Define by backup policy                                                                                                                                 | Backup expiry or secure destruction                           | Backup report, restore record                           |
| DSR case records             | Ticketing / case management   | Request closure                    | Define by legal and accountability policy                                                                                                               | Case retention rule                                           | Ticket retention config                                 |

## Rules

- Retention periods must be approved by privacy and system owners and implemented in tooling where possible.
- Deletion must cover primary stores, session stores, and operational copies where feasible.
- If deletion from backups is not practical, document compensating controls and backup expiry periods.
- File-based session purge is an interim control for single-instance deployments; production retention enforcement should move to a centralized store with native TTL or scheduled cleanup.
