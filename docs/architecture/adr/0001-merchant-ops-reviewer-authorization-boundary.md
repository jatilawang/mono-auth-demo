# ADR-0001: Merchant Ops Reviewer Authorization Boundary

- Status: Implemented
- Date: 2026-04-19
- Owners: Merchant Operations, Identity & Access, Customer Experience

## Context

Boundary `merchant-ops-svc` sudah memiliki:

- internal bearer token antar `apps/web` dan service
- request scope `public-onboarding` dan `internal-review`
- smoke test service untuk flow onboarding dan review

Namun sebelum keputusan ini diimplementasikan, endpoint internal merchant ops di `apps/web` masih berhenti pada level `session required`. Itu berarti:

- user yang hanya berhasil login masih bisa mencapai route internal review bila tidak ada policy role tambahan
- boundary `internal-review` di BFF belum mewakili ownership operasional Merchant Operations secara eksplisit
- dokumentasi arsitektur masih menyebut hardening security isolation belum selesai

## Decision

Kami menetapkan bahwa capability review internal merchant ops harus memakai authorization berbasis role reviewer, bukan hanya session presence.

Keputusan implementasinya:

1. Role reviewer dibaca dari claim token Keycloak dan disimpan ke server-side session aplikasi.
2. Role default untuk boundary ini adalah `merchant-ops-reviewer`, configurable lewat `MERCHANT_OPS_REVIEWER_ROLE`.
3. Semua route BFF merchant ops dengan scope `internal-review` wajib melewati guard reviewer bersama yang mengembalikan:
   - `401` bila session tidak ada
   - `403` bila session ada tetapi role reviewer tidak ada
4. Halaman internal `/dashboard/merchant-ops` juga wajib memakai guard reviewer yang sama.
5. Realm import development menyediakan user reviewer contoh untuk operasional lokal.
6. Verifikasi boundary authz harus punya e2e sendiri dari runtime `web`, terpisah dari smoke test `merchant-ops-svc`.
7. Identitas reviewer untuk keputusan review tidak boleh lagi dipercaya dari input form klien; reviewer harus diturunkan dari session server/BFF dan diteruskan ke `merchant-ops-svc` sebagai trusted boundary metadata.

## Consequences

Konsekuensi positif:

- boundary internal review sekarang merepresentasikan policy bisnis yang nyata, bukan hanya state login
- BFF dan page internal memakai satu helper authorization yang sama, sehingga policy tidak menyebar
- reviewer access bisa diaudit dari config role, realm seed, dan actor identity yang berasal dari session server

Tradeoff yang diterima:

- session aplikasi sekarang membawa role snapshot dari token saat login
- perubahan role di IdP baru efektif penuh setelah session user direfresh atau login ulang
- development environment membutuhkan realm import yang sinkron dengan role reviewer

## Evidence

Implementasi utama:

- `packages/identity-auth/src/server/oidc.ts`
- `packages/identity-auth/src/server/session.ts`
- `packages/identity-auth/src/server/routes.ts`
- `apps/web/src/features/merchant-operations-console/server/access.ts`
- `apps/web/src/features/merchant-operations-console/server/service.ts`
- `apps/web/src/features/merchant-operations-console/components/merchant-operations-console.tsx`
- `apps/web/src/app/dashboard/merchant-ops/page.tsx`
- `apps/web/src/app/api/merchant-applications/route.ts`
- `apps/web/src/app/api/merchant-category-suggestions/route.ts`
- `apps/web/src/app/api/merchant-category-suggestions/[suggestionId]/review/route.ts`
- `services/merchant-ops-svc/src/http.ts`
- `services/merchant-ops-svc/src/merchant-ops.ts`
- `infra/keycloak/mono-realm.json`
- `scripts/e2e-merchant-ops-web-authz.mjs`

Verification yang sudah dijalankan:

- `pnpm --filter @repo/identity-auth check-types`
- `pnpm --filter web check-types`
- `docker compose -f docker-compose.yml -f docker-compose.prod.yml exec -T web pnpm e2e:merchant-ops-web-authz`

Hasil e2e runtime `web`:

```json
{"basicSessionStatus":403,"noSessionStatus":401,"reviewerRole":"merchant-ops-reviewer","reviewerSessionStatus":200,"status":"ok"}
```

## Follow-up

Status tindak lanjut yang masih terbuka:

| Item | Status | Notes |
| --- | --- | --- |
| Pindahkan reviewer authorization dari role tunggal ke policy/claim yang lebih spesifik | Planned | Langkah berikut saat ada perbedaan reviewer read-only vs approver. |
| Tambahkan observability authz decision untuk route internal merchant ops | Planned | Minimal decision log dan denial count per route. |
| Pastikan provisioning user/role reviewer non-dev tidak bergantung realm seed statis | Planned | Butuh proses IAM atau bootstrap terpisah per environment. |
| Satukan actor identity reviewer dengan audit log persisten lintas boundary | Implemented | Keputusan review sekarang memakai actor identity yang diturunkan dari session BFF dan ditulis ke audit event `merchant-ops-svc`. |
| Selesaikan packaging/runtime `checkout-worker` agar stack orchestration kembali hijau | Tracked elsewhere | Lihat [ADR-0002](./0002-checkout-worker-runtime-packaging.md). |

## Review Trigger

ADR ini harus direview ulang bila salah satu kondisi berikut terjadi:

- merchant ops membutuhkan lebih dari satu role internal
- reviewer authorization perlu memakai group, claim, atau policy engine
- `packages/identity-auth` dipromosikan menjadi service mandiri
- route internal merchant ops diekspos ke consumer runtime selain `apps/web`
