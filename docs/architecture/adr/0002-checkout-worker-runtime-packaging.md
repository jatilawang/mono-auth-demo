# ADR-0002: Checkout Worker Runtime Packaging

- Status: Implemented
- Date: 2026-04-19
- Owners: Customer Experience, Platform Engineering

## Context

Boundary orchestration checkout saat ini terdiri dari:

- `packages/checkout-orchestration` sebagai package workflow
- `checkout-worker` sebagai runtime worker terpisah
- `temporal` sebagai workflow engine

Secara arsitektur, pembagian ini sudah benar. Namun sebelum perubahan ini, runtime `checkout-worker` di stack Compose production-style belum stabil. Container worker restart loop karena image runner hanya membawa `root node_modules`, startup dilakukan lewat `pnpm --filter` yang mengeksekusi script package lokal, dan dependency native Temporal membutuhkan runtime glibc yang tidak cocok dengan image Alpine generik repo ini.

Gejala yang terlihat sebelum implementasi:

- container `checkout-worker` tidak bertahan hidup pada stack production-style
- startup worker bergantung pada binary package lokal yang tidak ikut tercopy ke runner
- native bridge Temporal gagal diload pada runner Alpine karena binary yang terpasang membutuhkan glibc
- failure mode runtime tersembunyi di balik wrapper `pnpm --filter`

Akibatnya, orchestration layer sudah ada di desain, tetapi belum bisa disebut operasional penuh pada boundary runtime-nya.

## Decision

Kami menetapkan bahwa `checkout-worker` harus diperlakukan sebagai runtime production-style yang eksplisit, bukan sekadar package script yang “kebetulan dijalankan” di container.

Keputusan implementasinya:

1. `checkout-worker` sekarang memakai base image sendiri berbasis Debian slim (`worker-base`), terpisah dari base Alpine service lain, agar native bridge Temporal berjalan pada runtime glibc yang kompatibel.
2. Image runner tetap memakai source-first runtime saat ini, tetapi startup worker sekarang memanggil binary package lokal secara langsung: `packages/checkout-orchestration/node_modules/.bin/tsx`.
3. Stage `worker-deps` dan `checkout-worker-runner` menyalin `packages/checkout-orchestration/node_modules` agar dependency graph package lokal yang memang dibutuhkan startup benar-benar ada di image.
4. Startup worker tidak lagi lewat `pnpm --filter`, sehingga tidak memicu Corepack download dan tidak bergantung pada package-manager wrapper saat boot.
5. Worker sekarang menulis log bootstrap, ready, shutdown request, dan bootstrap failure agar operability boundary-nya lebih jelas.
6. Compose/CI menambahkan smoke verification `pnpm e2e:checkout-worker-runtime` yang memeriksa `checkout-worker` benar-benar berada pada state `running`.

## Consequences

Konsekuensi positif:

- stack orchestration kembali konsisten dengan niat arsitekturnya
- `TEMPORAL_ENABLED=true` tidak lagi bergantung pada worker yang restart loop akibat layout image yang tidak lengkap atau mismatch libc runtime
- deployability checkout saga sekarang bisa dinilai dari runtime verification yang repeatable, bukan hanya dari package typecheck

Tradeoff yang diterima:

- worker sekarang punya base image khusus, sehingga pipeline build-nya sedikit lebih kompleks dibanding service lain
- worker masih menjalankan source TypeScript lewat `tsx`, sehingga strategi artifact `dist` belum dipilih
- image runner tetap membawa sebagian dependency graph package manager, meskipun startup path-nya sekarang sudah eksplisit

## Evidence

Evidence sebelum perbaikan:

- `docker compose -f docker-compose.yml -f docker-compose.prod.yml ps` menunjukkan `checkout-worker` restart loop
- log container menunjukkan `tsx: not found` dari script `pnpm --filter @repo/checkout-orchestration worker`
- setelah dependency graph package lokal dibawa ke image, log berikutnya menunjukkan `ERR_DLOPEN_FAILED` dari `@temporalio/core-bridge` pada runner Alpine

Evidence implementasi:

- `docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build temporal checkout-worker`
- `pnpm e2e:checkout-worker-runtime`
- `.github/workflows/ci.yml` job `checkout-worker-runtime`

Boundary lain yang tetap tidak terblokir:

- `merchant-ops-svc` smoke test tetap lolos
- authz BFF merchant ops tetap lolos
- `web` dan `merchant-ops-svc` tetap hidup pada stack yang sama

## Follow-up

Status tindak lanjut yang masih terbuka:

| Item | Status | Notes |
| --- | --- | --- |
| Evaluasi apakah worker perlu dipromosikan ke artifact `dist` saat boot time atau image size jadi concern | Planned | Belum mendesak setelah startup path image stabil. |
| Tambahkan metrics dan correlation log untuk aktivitas workflow | Planned | Logging lifecycle baru menyelesaikan baseline operability. |
| Pertimbangkan health signal yang lebih kaya dari sekadar process liveness | Planned | Misalnya metrics endpoint atau heartbeat observability eksternal. |

## Review Trigger

ADR ini harus direview ulang bila salah satu kondisi berikut terjadi:

- worker dipindah ke artifact `dist` atau service build pipeline mandiri
- orchestration layer dipromosikan menjadi boundary deployment yang lebih tegas
- startup path worker berubah lagi dan memerlukan kontrak image baru
