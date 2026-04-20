# ADR-0006: Web Channel Runtime Is Vite SPA Plus Node BFF

- Status: Implemented
- Date: 2026-04-20
- Owners: Customer Experience, Identity & Access, Platform Engineering

## Context

Sebelum keputusan ini dipaku, repository sudah bergerak ke arah channel app/BFF yang hybrid, tetapi dokumentasi, test, dan sebagian asumsi implementasi masih mewarisi model lama seolah `apps/web` adalah app Next.js penuh.

Akibat mismatch itu:

- dokumen arsitektur masih menyebut `apps/web` sebagai runtime Next.js walaupun browser routing sudah lebih cocok ditangani sebagai SPA
- sebagian test auth mencoba membuktikan login berhasil dengan mencari HTML dashboard server-rendered
- package auth sempat tetap diasumsikan bisa memakai primitive framework-specific, padahal sekarang dipakai dari runtime Node BFF yang lebih eksplisit
- boundary `src/app`, `src/server`, `src/router.tsx`, dan `src/main.tsx` belum terdokumentasi sebagai kontrak runtime resmi

Migrasi yang selesai pada 2026-04-20 menunjukkan bahwa model yang benar untuk `apps/web` saat ini adalah:

- browser route dan page composition hidup sebagai SPA React Router
- auth, callback, session lookup, dashboard data, dan proxy route internal tetap hidup di Node BFF
- capability auth perlu tetap runtime-neutral agar tidak mengunci package shared ke framework tertentu

## Decision

Kami menetapkan bahwa runtime resmi `apps/web` adalah **Vite-built SPA + Node BFF**, bukan lagi Next.js app framework penuh.

Keputusan implementasinya:

1. Entry point browser resmi adalah `src/main.tsx` dan `src/router.tsx`.
2. Entry point server resmi adalah `src/server/**`, yang menangani bootstrap HTTP runtime, static asset serving, security header, dan dispatch route internal.
3. `src/app/**` tetap dianggap orchestration-only untuk page module dan API module yang dipanggil oleh BFF, bukan tempat menaruh domain logic berat atau coupling framework-specific.
4. `packages/identity-auth` harus tetap berbasis primitive standar `Request`/`Response`, URL, dan cookie helper sendiri. Dependensi ke `next/server` atau primitive framework-specific lain tidak boleh kembali masuk ke package shared ini.
5. Verifikasi auth/dashboard untuk `web` harus mengikuti kontrak runtime yang baru:
   - `/api/auth/login` melakukan redirect ke Keycloak
   - `/api/auth/callback` menyelesaikan session server-side dan redirect ke `/dashboard`
   - browser hanya menyimpan opaque session cookie
   - state session dan data dashboard dibuktikan dari `/api/session` dan `/api/dashboard`, bukan dari HTML SSR yang spesifik
6. Compatibility shim `next/link` dan `next/navigation` boleh dipakai sementara untuk mempercepat migrasi, tetapi bukan arah arsitektur jangka panjang.

## Consequences

Konsekuensi positif:

- boundary channel/browser dan boundary BFF menjadi lebih eksplisit
- package auth menjadi lebih portabel dan lebih siap diekstrak bila trigger operasional nyata muncul
- test e2e auth menjadi lebih jujur terhadap kontrak runtime yang benar
- docs repo tidak lagi mendorong tim kembali ke asumsi framework lama

Tradeoff yang diterima:

- beberapa page sekarang dirender sebagai shell SPA, sehingga assertion yang sebelumnya bergantung pada SSR harus ditulis ulang
- repo masih membawa sebagian struktur/folder warisan `src/app` dan compatibility shim dari fase transisi
- tim perlu lebih disiplin membedakan kontrak browser route dengan kontrak API/BFF

## Evidence

Evidence implementasi:

- `apps/web/src/main.tsx`
- `apps/web/src/router.tsx`
- `apps/web/src/server/runtime.ts`
- `packages/identity-auth/src/server/http.ts`
- `packages/identity-auth/src/server/routes.ts`
- `scripts/e2e-auth-login.mjs`

Verification yang dipakai saat keputusan ini ditetapkan:

- `pnpm --filter web build`
- `pnpm --filter web check-types`
- `curl -I http://localhost:3000`
- `pnpm e2e:auth-login`

## Follow-up

| Item | Status | Notes |
| --- | --- | --- |
| Rapikan compatibility shim `next/link` dan `next/navigation` setelah page/client migration stabil | Planned | Bukan blocker runtime, tetapi jangan dibiarkan menjadi dependency permanen tanpa owner. |
| Ratakan dokumentasi struktur app agar tidak lagi bias Next.js | Implemented | `README`, `apps/web/README`, `project-structure`, dan assessment arsitektur diperbarui bersama ADR ini. |
| Standardisasi verification gate production-like lokal agar migrasi berikutnya tidak mengulang jebakan yang sama | Implemented | Ditetapkan dan dijalankan lewat [ADR-0007](./0007-standardize-production-like-local-verification-and-release-gate.md). |

## Review Trigger

ADR ini harus direview ulang bila salah satu kondisi berikut terjadi:

- `apps/web` dipindah lagi ke framework server-routed penuh
- browser router tidak lagi React Router/Vite-style SPA
- `packages/identity-auth` diekstrak menjadi service mandiri atau adapter framework-specific kembali dibutuhkan
