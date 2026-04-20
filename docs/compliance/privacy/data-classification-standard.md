# Data Classification Standard

## Classes

| Class                    | Description                                            | Examples                                                                | Minimum handling                                                                        |
| ------------------------ | ------------------------------------------------------ | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Public                   | Safe for public disclosure                             | Marketing copy, public docs                                             | No confidentiality control required beyond integrity management                         |
| Internal                 | Business information not intended for public release   | Roadmaps, internal runbooks, non-sensitive metrics                      | Authenticated access, no public sharing without approval                                |
| Confidential             | Sensitive business or security information             | Internal architecture, scan results, backup procedures                  | Least privilege, encrypted transit, controlled sharing                                  |
| Restricted Personal Data | Data relating to an identifiable person or credentials | Email, username, subject identifier, auth logs, tokens, backup extracts | Need-to-know access, encrypted transit and storage, retention limits, deletion workflow |

## Additional rules

- Classify new fields before release and update the PII inventory if the field identifies or can be linked to a person.
- Treat bearer tokens, reset links, and backup extracts as restricted even if transient.
- Avoid storing restricted data in browser storage unless explicitly approved and documented.
