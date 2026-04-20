# ADR-0007: Standardize Production-Like Local Verification and Release Gate

- Status: Implemented
- Date: 2026-04-20
- Owners: Platform Engineering, Identity & Access, Merchant Operations, Checkout & Orders

## Context

Verifikasi migrasi `apps/web` ke Vite SPA + Node BFF membuka pola kegagalan yang tidak terlihat pada mode development biasa:

- build context Docker sempat membengkak karena cache lokal seperti `.pnpm-store` ikut terbawa
- stack production-like gagal karena `.env` lokal masih menimpa `.env.example` dengan credential database lama, secret placeholder, atau token internal placeholder
- placeholder secret/token yang masih “cukup untuk dev” sengaja dipaksa gagal pada jalur production config
- guardrail URL/SSL sempat salah menganggap host internal Compose satu label seperti `postgres` dan `merchant-ops-svc` sebagai host remote
- runner image yang mengeksekusi migration package workspace gagal karena dependency package-local tidak ikut terbawa ke image
- e2e auth awalnya gagal bukan karena auth flow rusak, tetapi karena test masih mengasumsikan HTML SSR lama

Masalah-masalah tersebut mahal secara waktu karena tersebar di banyak layer:

- `.dockerignore`
- `.env` dan Compose
- runtime config service/package
- image packaging
- test e2e
- dokumentasi operasi lokal

Tanpa keputusan arsitektur yang eksplisit, tim akan terus mengulang pola “lulus di dev, pecah di production-like lokal”.

## Decision

Kami menetapkan bahwa stack production-like lokal harus diperlakukan sebagai **release gate resmi** untuk perubahan yang menyentuh boundary runtime utama.

Implementasi keputusannya:

1. Perubahan pada `apps/web`, `packages/identity-auth`, `packages/order-management`, `services/merchant-ops-svc`, dan `checkout-worker` wajib punya jalur verifikasi `docker-compose.prod.yml`, bukan hanya `dev`.
2. Repo harus memiliki profile environment local-production yang resmi dan repeatable, termasuk:
   - source env yang jelas
   - override yang wajib untuk secret/token local-production
   - credential Postgres boundary yang benar untuk auth dan storefront
   - penegasan bahwa `.env` lokal menang atas `.env.example`
3. `.dockerignore` diperlakukan sebagai bagian dari kontrak deployability. Cache lokal besar dan artifact editor tidak boleh lagi diam-diam ikut ke build context.
4. Guardrail production tetap ketat untuk host remote, tetapi host internal Compose satu label harus diakui sebagai network internal lokal yang valid.
5. Script verifikasi dan e2e harus diuji terhadap kontrak runtime yang benar:
   - SPA+BFF diuji lewat redirect/API/session contract
   - flow upload aset storefront diuji lewat upload multipart ke BFF dan fetch balik dari `/api/assets/*`
   - script yang butuh filesystem container harus dijalankan dari konteks container
   - smoke test service internal harus memakai token/env yang sama dengan stack hidup
6. Repo harus menyediakan satu entrypoint verifikasi yang repeatable agar tim tidak menyusun ulang command dari chat history.

## Consequences

Konsekuensi positif yang diharapkan:

- kegagalan packaging, env, dan guardrail muncul lebih awal
- tim tidak lagi menyamakan “lulus di dev” dengan “siap release”
- test dan dokumentasi menjadi lebih sinkron dengan runtime yang benar-benar dijalankan

Tradeoff yang diterima:

- jalur verifikasi lokal menjadi lebih mahal dibanding sekadar `dev`
- dokumentasi operasi harus dirawat lebih disiplin
- local-production profile mungkin butuh nilai override yang berbeda dari kebiasaan `.env` dev sederhana

## Immediate Lessons To Preserve

Hal-hal berikut sudah terbukti dan tidak boleh dilupakan:

- runtime production-like tidak boleh lagi bergantung pada filesystem host untuk session auth atau metadata storefront
- placeholder internal token dan auth secret tidak boleh lolos di jalur production-like
- `order-management` migration/runtime butuh dependency package-local yang benar di image runner
- host Compose satu label adalah host internal, bukan otomatis host internet
- e2e auth `web` harus memeriksa redirect + `/api/session` + `/api/dashboard`, bukan HTML dashboard SSR

## Follow-up

| Item | Status | Notes |
| --- | --- | --- |
| Satukan profile environment local-production | Implemented | `scripts/with-local-production-env.sh` menjadi entrypoint resmi local-production dan sekarang juga menangani override placeholder secara aman. |
| Konsolidasikan satu release gate/script verifikasi | Implemented | CI dan local-production sekarang menjalankan auth e2e, storefront asset upload e2e, merchant-ops authz, dan runtime smoke yang relevan. |
| Audit semua e2e/smoke script yang masih membawa asumsi runtime lama | In Progress | Mayoritas jalur utama sudah dipindahkan ke konteks container/stack yang benar, tetapi audit penuh masih berlanjut untuk script tambahan. |

## Review Trigger

ADR ini harus direview ulang bila:

- boundary runtime utama bertambah atau berubah signifikan
- local-production profile resmi berubah signifikan
- release gate production-like pindah ke entrypoint atau runner lain
