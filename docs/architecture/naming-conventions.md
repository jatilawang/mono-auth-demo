# Naming Conventions

## Workspace

- App: `<domain>-<channel>`
- Service: `<domain>-svc`
- Package: `@repo/<domain>-<artifact>`
- Feature folder: `kebab-case`

## Runtime and integration

- Environment variable: `<CONTEXT>_<PURPOSE>`
- Domain event/topic: `<domain>.<aggregate>.<event>`
- Docker service/container alias: selaras dengan nama capability, mis. `web`, `docs`, `keycloak`, `temporal`, `identity-svc`

## Why this matters

Naming harus memberi sinyal boundary. Jika nama artefak tidak menunjukkan domain dan bentuk deployability-nya, tim akan mencampur app, package, dan service tanpa sadar.
