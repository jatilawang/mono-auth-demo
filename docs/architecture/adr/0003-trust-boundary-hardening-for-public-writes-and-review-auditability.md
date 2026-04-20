# ADR-0003: Trust Boundary Hardening for Public Writes and Review Auditability

- Status: Implemented
- Date: 2026-04-19
- Owners: Trust & Compliance, Merchant Operations, Identity & Access, Customer Experience, Platform Engineering

## Context

Repository ini sudah punya baseline authorization, correlation ID, dan dokumen compliance. Namun sebelum hardening ini diimplementasikan, masih ada gap nyata pada boundary yang paling sensitif:

- endpoint auth dan onboarding publik belum punya throttle baseline untuk anti-abuse
- endpoint write masih menerima body tanpa batas eksplisit yang bisa diaudit
- mutation berbasis session belum punya same-origin guard eksplisit di BFF
- keputusan review kategori merchant masih menerima `reviewedBy` dari klien, sehingga actor identity belum berasal dari trust boundary server
- `merchant-ops-svc` belum punya audit trail persisten untuk submit onboarding, submit usulan kategori, dan keputusan review
- production config masih berisiko menerima placeholder secret atau koneksi database non-local tanpa SSL discipline

Untuk target ISO/IEC 27001:2022 dan ISO/IEC 27701:2025, gap ini terlalu dekat dengan kontrol nyata soal access control, secure development, logging, privacy by design, dan accountability.

## Decision

Kami menetapkan bahwa boundary publik dan privileged write path harus di-hardening sebagai trust boundary eksplisit, bukan hanya lewat validasi payload domain.

Keputusan implementasinya:

1. `apps/web` menjadi enforcement point pertama untuk:
   - rate limiting auth dan public write
   - body-size limit pada endpoint write
   - same-origin guard pada mutation berbasis session
2. `merchant-ops-svc` tetap melakukan enforcement kedua untuk body-size limit dan public rate limiting agar BFF bukan satu-satunya line of defense.
3. Actor identity reviewer untuk flow `internal-review` tidak lagi berasal dari payload klien. BFF mengambil actor dari session reviewer dan meneruskan metadata actor ke service lewat trusted internal header.
4. `merchant-ops-svc` harus menulis audit event persisten untuk:
   - merchant application submitted
   - merchant category suggestion submitted
   - merchant category suggestion reviewed
5. Audit actor untuk requester publik dipseudonimkan pada field actor subject agar audit trail tidak membuat salinan email mentah yang tidak perlu.
6. Runtime production harus gagal start bila:
   - placeholder secret/token development masih dipakai
   - Postgres non-local tidak memakai `sslMode=require` pada boundary yang relevan
7. File-based state yang masih tersisa untuk single-host runtime harus minimal memakai permission directory/file yang lebih ketat sebagai interim control.

## Consequences

Konsekuensi positif:

- boundary publik sekarang punya baseline anti-abuse yang lebih defensible
- actor identity untuk review internal menjadi lebih dapat dipercaya dan cocok untuk audit
- evidence compliance sekarang bisa mengarah ke kontrol teknis nyata, bukan hanya policy text
- audit trail sensitif sudah persisted di boundary merchant ops

Tradeoff yang diterima:

- rate limiting saat ini masih in-memory dan single-instance
- ada penambahan env vars dan validasi startup yang bisa membuat runtime gagal start bila config tidak disiplin
- BFF dan service sekarang berbagi kontrak trusted metadata actor untuk reviewer
- audit trail publik memakai actor subject yang dipseudonimkan, jadi investigasi identitas tetap perlu join ke record domain yang tepat

## Evidence

Implementasi utama:

- `apps/web/src/features/security/server/request-controls.ts`
- `apps/web/src/middleware.ts`
- `apps/web/src/app/api/auth/login/route.ts`
- `apps/web/src/app/api/auth/register/route.ts`
- `apps/web/src/app/api/auth/callback/route.ts`
- `apps/web/src/app/api/merchant-applications/route.ts`
- `apps/web/src/app/api/merchant-category-suggestions/route.ts`
- `apps/web/src/app/api/merchant-category-suggestions/[suggestionId]/review/route.ts`
- `apps/web/src/app/api/my-store/route.ts`
- `apps/web/src/app/api/my-store/products/route.ts`
- `apps/web/src/app/api/orders/checkout/route.ts`
- `apps/web/src/features/merchant-operations-console/server/service.ts`
- `apps/web/src/features/merchant-operations-console/components/merchant-operations-console.tsx`
- `packages/identity-auth/src/server/config.ts`
- `packages/identity-auth/src/server/session.ts`
- `packages/merchant-ops-contract/src/index.ts`
- `services/merchant-ops-svc/src/config.ts`
- `services/merchant-ops-svc/src/http.ts`
- `services/merchant-ops-svc/src/merchant-ops.ts`
- `services/merchant-ops-svc/migrations/0003_audit_log.sql`

Verification yang sudah dijalankan:

- `pnpm lint`
- `pnpm check-types`
- `pnpm build --filter web`
- `pnpm build --filter docs`

## Follow-up

Status tindak lanjut yang masih terbuka:

| Item | Status | Notes |
| --- | --- | --- |
| Pindahkan rate limiting dari in-memory ke kontrol terpusat lintas instance | Planned | Lihat [ADR-0004](./0004-centralized-abuse-protection-and-shared-rate-limiting.md). |
| Hapus file-based session store dan prototype store dari runtime yang ingin lebih production-like | Completed | Implementasi Postgres-backed session/storefront sudah masuk; lihat [ADR-0005](./0005-replace-file-based-session-and-prototype-store-persistence.md). |
| Tambahkan shipping audit event ke sink operasional/observability terpusat | Planned | Tabel audit lokal baru menyelesaikan baseline persistence. |
| Definisikan retention dan access review khusus untuk audit event merchant ops | Planned | Dibutuhkan untuk evidence ISO 27001/27701 yang lebih lengkap. |

## Review Trigger

ADR ini harus direview ulang bila salah satu kondisi berikut terjadi:

- ada replica/runtimes baru sehingga rate limiting in-memory tidak lagi memadai
- BFF tidak lagi menjadi satu-satunya trust boundary untuk reviewer flow
- audit event merchant ops dipindah ke event stream atau observability platform lain
- storage boundary auth/storefront berubah lagi secara signifikan
