# Hybrid Operating Model

## Tujuan

Repository ini memakai pendekatan hybrid:

- monorepo untuk menjaga satu source of truth atas code, contract, compliance, dan infra bootstrap
- microservice hanya untuk capability yang memang butuh isolation boundary operasional

## Decision rule

Capability tetap berada di `packages/*` bila:

- masih dipakai terutama oleh satu app/BFF
- perubahan butuh koordinasi atomik dengan channel
- belum ada alasan scaling atau security boundary terpisah

Capability dipromosikan ke `services/*` bila:

- ada lebih dari satu runtime consumer dan perubahan tidak lagi sehat bila dikirim atomik
- release cadence harus independen
- blast radius harus dipisah
- secret, compliance scope, atau SLO membutuhkan isolasi

## Current recommendation

- `apps/web` tetap menjadi channel app/BFF
- auth dipusatkan di `packages/identity-auth`
- orkestrasi transaksi lintas capability yang long-running memakai Temporal sebagai platform dependency, bukan diletakkan di route handler BFF
- `services/identity-svc` baru dibuat saat extraction trigger di atas benar-benar terjadi
- `apps/docs` menjadi architecture portal yang membaca data dari `@repo/architecture`

## Current decision trail

- Hardening trust boundary public write dan auditability reviewer dicatat di [ADR-0003](./adr/0003-trust-boundary-hardening-for-public-writes-and-review-auditability.md).
- Rate limiting terpusat lintas instance masih `Proposed` di [ADR-0004](./adr/0004-centralized-abuse-protection-and-shared-rate-limiting.md).
- Penggantian file-based session dan prototype store persistence sudah `Implemented` di [ADR-0005](./adr/0005-replace-file-based-session-and-prototype-store-persistence.md).
- Keputusan menahan `order-management` sebagai capability embedded sampai ada runtime ketiga atau SLA/cadence terpisah dicatat di [ADR-0008](./adr/0008-keep-order-management-embedded-until-third-runtime-or-independent-sla.md).
- Runtime resmi `apps/web` sebagai Vite SPA + Node BFF dicatat di [ADR-0006](./adr/0006-web-channel-runtime-is-vite-spa-plus-node-bff.md).
- Standardisasi release gate production-like lokal sudah `Implemented` di [ADR-0007](./adr/0007-standardize-production-like-local-verification-and-release-gate.md).
- Artefak offline minimum untuk verification readiness dicatat di [ADR-0009](./adr/0009-prepare-offline-verification-artifacts-and-internal-mirrors.md).
- Tindak lanjut lifecycle capability seller/storefront sebelum service extraction dicatat di [ADR-0010](./adr/0010-clarify-storefront-seller-capability-lifecycle-before-service-extraction.md).
- Breakdown implementasinya ada di [implementation-backlog.md](./implementation-backlog.md).
- Memo opsi awal untuk `A1` dan `B1` ada di [decision-memos/](./decision-memos/README.md).
