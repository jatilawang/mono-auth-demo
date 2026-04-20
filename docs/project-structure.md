# Project Structure

This workspace is organized for long-lived ownership boundaries instead of route-first sprawl.

## Monorepo rules

- `apps/*` contains deployable applications only.
- `packages/*` contains reusable workspace libraries, domain capabilities, contracts, and tooling presets.
- `services/*` is reserved for independently deployable microservices with real operational boundaries.
- Infrastructure entrypoints such as Docker and Compose stay at repo root.
- Team ownership boundaries and review paths are defined in `docs/architecture/team-boundaries.md`.

## App rules

Each app should follow this shape:

```text
apps/<app-name>/
  index.html    # optional SPA shell for Vite-style apps
  src/
    app/        # route modules, API adapters, route-adjacent composition
    server/     # optional Node/BFF runtime, static serving, request dispatch
    router.tsx  # optional browser router entrypoint for SPA apps
    main.tsx    # optional client bootstrap entrypoint
    config/     # app metadata, navigation models, environment-safe constants
    features/   # feature slices; each feature owns its UI and helpers
  public/       # optional framework/static assets
```

`src/app` tetap dianggap orchestration-only, baik app itu SPA+BFF seperti `apps/web` maupun framework-routed app lain. Client state, reusable page sections, route-adjacent UI, dan helper feature harus tetap hidup di bawah feature slice yang punya owner jelas, bukan di folder generik seperti `components`, `context`, atau `hooks`.

## Placement conventions

- Keep `src/app/**` thin. A route should mostly compose a feature entrypoint.
- Keep `src/server/**` thin as well. HTTP bootstrap, security headers, and dispatch boleh hidup di sana, tetapi domain logic tetap turun ke `features/*` atau `packages/*`.
- Put page-specific components under `src/features/<feature>/components`.
- Put feature-owned state under `src/features/<feature>/context` or `src/features/<feature>/store`.
- Keep cross-route app shell pieces in a named feature such as `storefront`, not in a global `components` folder.
- Put app-support slices such as `experience-ui`, `observability`, `merchant-operations-console`, and `orders` under `src/features/*` as well; they still need a named owner, not a generic top-level folder.
- Put app-level copy, metadata, and navigation definitions under `src/config`.
- Promote domain logic to `packages/<domain>-<artifact>` before jumping to a service split.
- Promote code to `packages/ui` only when it is truly shared across apps.
- Avoid cross-feature imports when a dependency can move into `config` or a shared package.
- Do not encode framework lock-in inside shared packages. Jika sebuah capability dipakai lintas runtime seperti `packages/identity-auth`, pakai primitive standar (`Request`/`Response`, URL, cookie helper) dan biarkan adapter framework hidup di app layer.

## Hybrid service rule

- Keep a capability in `packages/*` while it is still embedded and benefits from atomic changes with its consumers.
- Promote a capability to `services/*` when scaling, release cadence, blast radius, or security/compliance scope needs isolation.
- Do not create placeholder services. A new service must arrive with code, owner, contract, and deploy path.

## Naming conventions

- App: `<domain>-<channel>`
- Service: `<domain>-svc`
- Package: `@repo/<domain>-<artifact>`
- Feature folder and documentation file: `kebab-case`

## Scaling guidance

- Add new domains as new folders under `src/features`, not as larger route files.
- Keep infra concerns out of UI packages.
- When a feature becomes shared across multiple apps, extract it deliberately into a workspace package with a narrow API.
- Before adding a new top-level area, decide which team is accountable for it and whether it belongs to a core, supporting, or generic domain.
