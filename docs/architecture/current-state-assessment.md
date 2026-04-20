# Current State Assessment

Assessment ini merekam kondisi arsitektur repository per **2026-04-20** dan disinkronkan dengan implementasi code yang aktif saat ini.

## Executive Summary

Repository ini **sudah berjalan sebagai hybrid runtime**, bukan lagi sekadar modular monolith dalam satu monorepo.

Model runtime yang aktif saat ini:

- `apps/web` berperan sebagai **channel app + BFF**
- `services/merchant-ops-svc` berperan sebagai **internal service resmi**
- `packages/merchant-ops-contract` menjadi **shared contract** untuk boundary merchant ops
- `packages/identity-auth` tetap menjadi **embedded auth capability**
- `packages/checkout-orchestration` bersama `checkout-worker` dan `temporal` membentuk **workflow orchestration layer**
- `packages/order-management` tetap menjadi **embedded shared capability**, tetapi sekarang **Postgres-backed** dan dipakai oleh **dua runtime**: `web` dan `checkout-worker`
- `apps/web/src/features/catalog/server/storefront.ts` masih memegang **app-local storefront capability** untuk flow toko warga dan produk owner-local, tetapi metadata-nya sekarang **Postgres-backed** dan aset binernya disimpan di MinIO melalui BFF `web`
- `keycloak`, `postgres`, `rabbitmq`, dan `temporal` diperlakukan sebagai **platform dependency**

Kesimpulan praktis:

- `merchant-ops-svc` sudah cukup matang untuk diperlakukan sebagai service resmi
- `identity-auth` sebaiknya **tetap embedded dulu**
- `order-management` adalah boundary yang **paling dekat** ke trigger promosi menjadi service, tetapi **belum perlu dipromosikan sekarang**
- local-production release gate sekarang **cukup eksplisit** untuk dijalankan berulang, termasuk baseline artefak offline minimum
- stack ini **belum production-grade penuh**, terutama karena masih ada capability demo-grade di `apps/web` dan isolasi database masih sebatas cluster shared dengan credential per-boundary

## Current State

```text
[Browser]
   |
   v
[apps/web - Vite SPA + Node BFF]
   | \
   |  +-- in-process --> [packages/identity-auth]
   |  +-- in-process --> [packages/order-management/server]
   |  +-- Postgres --> [storefront database: storefront]
   |  +-- object storage via BFF --> [MinIO storefront assets]
   |  +-- HTTP + internal token + scope --> [services/merchant-ops-svc]
   |  +-- Temporal client --> [temporal]
   |                                |
   |                                v
   |                          [checkout-worker]
   |                                |
   |                                +-- in-process --> [packages/checkout-orchestration]
   |                                +-- in-process --> [packages/order-management/server]
   |
   +-- OIDC --> [keycloak]

[merchant-ops-svc] --> [postgres database: merchant_ops]
[packages/identity-auth] --> [postgres database: identity_auth]
[packages/order-management] --> [postgres database: order_management]
[apps/web storefront capability] --> [postgres database: storefront]
[keycloak] --> [postgres database: keycloak]
[merchant-ops-svc] --> [outbox table] --> [RabbitMQ exchange]
```

## Component Assessment

### Web / BFF

- `apps/web` adalah boundary experience dan BFF.
- Runtime browser `web` sekarang berbentuk SPA React Router yang dibangun dengan Vite, sedangkan route auth, session, dashboard data, dan proxy/service route tetap dijalankan oleh Node BFF di `src/server`.
- Route auth masih memakai capability embedded dari `packages/identity-auth`.
- Route merchant di `apps/web/src/app/api/merchant-*/**` tetap tipis dan meneruskan request ke `merchant-ops-svc`.
- Checkout route memanggil workflow orchestration bila `TEMPORAL_ENABLED=true`, dan jatuh kembali ke create order lokal bila orchestration tidak aktif.
- Ada embedded capability app-local untuk toko warga di `apps/web/src/features/catalog/server/storefront.ts`.
- Capability storefront owner tersebut sekarang menyimpan metadata ke Postgres schema `storefront` dan aset biner ke MinIO, sehingga ketergantungan filesystem host untuk flow ini sudah hilang.
- Walaupun storage-nya sudah production-like, ownership/domain capability ini tetap berada di boundary `web` dan belum otomatis naik status menjadi domain core mandiri.
- Kontrak auth/dashboard yang benar untuk runtime ini adalah redirect + API/session contract, bukan HTML server-rendered pada route protected.

### Merchant Operations

- `merchant-ops-svc` sudah menjadi service internal yang nyata.
- Boundary ini sudah memiliki:
  - runtime config sendiri
  - HTTP server sendiri
  - Postgres access sendiri
  - health endpoint
  - internal bearer token
  - request scope `public-onboarding` dan `internal-review`
  - role-based reviewer authorization di BFF untuk endpoint internal
  - CI lane dan smoke test sendiri
  - outbox Postgres dan publisher RabbitMQ
- Contract merchant ops sudah dipisah ke `packages/merchant-ops-contract`.
- `packages/merchant-ops` sekarang berperan sebagai package domain/reference untuk seed data dan helper domain, bukan persistence runtime utama.
- Boundary event merchant ops **sudah event-ready di sisi publisher**, tetapi arsitektur ini **belum boleh di-claim sebagai event-driven architecture penuh** karena consumer boundary yang solid belum tampak di sisi lain.

### Identity

- `packages/identity-auth` masih embedded capability.
- Ini masih masuk akal karena consumer runtime utamanya masih `apps/web`.
- Session store sekarang sudah Postgres-backed, tetapi boundary auth masih layak tetap embedded karena consumer runtime utamanya masih `apps/web`.
- Keputusan saat ini: **tetap embedded dulu**, jangan diekstrak ke `identity-svc` sebelum ada kebutuhan operasional nyata.

### Checkout And Order Flow

- `packages/checkout-orchestration` sudah memindahkan saga checkout keluar dari route handler.
- `checkout-worker` menjadi runtime worker terpisah yang memproses workflow Temporal.
- `packages/order-management` sekarang **bukan file-based lagi**; persistence-nya sudah dipisah ke repository Postgres dengan migration versioned.
- Capability ini sekarang dipakai oleh **dua runtime berbeda**, yaitu `apps/web` dan `checkout-worker`.
- Artinya `order-management` adalah candidate paling dekat untuk promosi menjadi service, tetapi saat ini masih valid dipertahankan sebagai package embedded/shared karena:
  - consumer masih terkendali
  - release cadence masih bisa bergerak atomik
  - belum ada kebutuhan inbound API/service boundary yang berdiri sendiri

### Platform Dependencies

- `keycloak` dipakai sebagai external identity platform.
- `temporal` dipakai sebagai workflow engine untuk orchestration dan durable execution.
- `postgres` masih satu cluster shared, tetapi sekarang memakai **credential app per boundary** untuk `keycloak`, `identity_auth`, `storefront`, `merchant_ops`, dan `order_management`.
- `rabbitmq` sudah aktif sebagai transport untuk publisher side merchant ops.

## Explicit Decisions

1. **Pertahankan `merchant-ops-svc` sebagai service resmi.**
   Outbox + RabbitMQ diperlakukan sebagai fondasi integrasi berikutnya, bukan bukti bahwa semua boundary sudah event-driven.
2. **Biarkan `identity-auth` tetap embedded dulu.**
   Jangan promosikan ke service sebelum ada trigger operasional nyata.
3. **Pertahankan `order-management` sebagai package shared untuk sekarang.**
   Jangan promosikan ke `order-management-svc` saat ini, tetapi perlakukan sebagai candidate extraction paling dekat.
4. **Akui bahwa storefront owner flow di `apps/web` masih channel-owned capability.**
   Storage-nya sudah dipindah ke Postgres + MinIO, tetapi itu bukan alasan otomatis untuk mempromosikannya menjadi service/domain core mandiri.
5. **Perkuat isolasi credential database sekarang,** sambil mengakui bahwa isolasi fisik/cluster masih belum penuh.

## Strengths

- Struktur lane repo jelas: `apps/*`, `packages/*`, `services/*`.
- Merchant ops sudah punya separation sehat antara BFF, contract, service runtime, dan outbox publisher.
- Internal reviewer authorization merchant ops sudah ada sampai level BFF dan page internal.
- Identitas reviewer merchant ops sekarang berasal dari session server/BFF, bukan lagi dari input klien, sehingga audit trail reviewer lebih dapat dipercaya.
- Checkout long-running flow tidak lagi diletakkan langsung di route handler.
- `order-management` sudah Postgres-backed dan reusable lintas runtime.
- CI sudah mencakup build, image scan, auth e2e, dan smoke test merchant ops.
- `merchant-ops-svc` sekarang memiliki audit log persisten untuk event operasional sensitif dan anti-abuse baseline pada endpoint publik.

## Gaps

- `identity-auth` masih embedded, tetapi session store-nya sekarang sudah Postgres-backed.
- `order-management` sudah dipakai dua runtime, sehingga tekanan untuk ekstraksi service akan terus naik.
- `apps/web` masih memegang capability storefront owner di boundary channel; walaupun storage sudah Postgres + MinIO, domain ownership jangka panjangnya tetap perlu diputuskan bila seller flow tumbuh.
- Event integration saat ini baru kuat di sisi publisher merchant ops; consumer contract lintas boundary belum terlihat jelas.
- Postgres masih satu cluster shared. Credential boundary sudah dipisah, tetapi isolasi fisik, network policy, dan operational blast radius masih belum kuat.
- Observability sekarang punya request correlation dan latency log dasar, tetapi metrics/tracing yang lebih kaya belum menjadi baseline penuh.
- Rate limiting dan body-size enforcement sekarang sudah ada di boundary publik, tetapi masih bersifat single-instance in-memory dan belum menjadi kontrol terpusat lintas replica.

## Operational Lessons Already Paid For

Hal-hal ini sudah terbukti memakan waktu saat migrasi dan tidak boleh diulang:

1. `docker-compose.prod.yml` harus diperlakukan sebagai gate verifikasi utama, bukan jalur opsional setelah `dev`.
2. `.env` lokal meng-override `.env.example`; nilai lama yang tampak “aman untuk dev” seperti credential database usang, secret placeholder, atau token internal placeholder bisa membatalkan verifikasi production-like.
3. Host internal Docker Compose satu label seperti `postgres` dan `merchant-ops-svc` adalah bagian dari network internal lokal; guardrail production perlu tetap ketat untuk host remote, tetapi tidak boleh mematahkan runtime internal Compose.
4. Runner image yang mengeksekusi migration/startup package workspace harus membawa dependency package-local yang benar, bukan hanya `root node_modules`.
5. Test auth untuk `web` tidak boleh lagi mengasumsikan SSR HTML; yang harus diuji adalah redirect auth, opaque session cookie, `/api/session`, dan `/api/dashboard`.

## Scorecard

| Area | Score | Notes |
| --- | --- | --- |
| Monorepo governance | 8/10 | Workspace lane, CI, dan ownership boundary sudah jelas. |
| Domain boundary | 8/10 | Merchant ops sehat; auth tetap embedded by choice; order-management makin matang tetapi belum diekstrak. |
| Microservice implementation | 8/10 | `merchant-ops-svc` sudah first-class runtime dengan contract, outbox publisher, dan smoke test. |
| BFF discipline | 8/10 | Route merchant tipis; auth dan checkout cukup terkontrol. |
| Deployability | 8/10 | Compose, image target, dan verification lane runtime sudah ada untuk service utama dan worker orchestration. |
| Security isolation | 7.5/10 | Internal token, request scope, reviewer authz, dan credential DB per boundary sudah ada; physical isolation masih belum kuat. |
| Data isolation | 7/10 | Database logical dan credential app sudah dipisah, tetapi masih satu cluster shared. |
| Observability | 6.5/10 | Correlation ID dan latency log sudah ada di web, service, dan worker; metrics/tracing lanjutan belum lengkap. |
| Production readiness | 6.5/10 | Layak untuk demo serius dan iterasi arsitektur, belum untuk klaim production-grade penuh. |

## Recommended Next Steps

1. Pertahankan `merchant-ops-svc` sebagai service resmi dan jadikan outbox/event flow sebagai **kontrak integrasi berikutnya** untuk consumer boundary yang nyata.
2. Tahan ekstraksi `identity-auth` sampai ada trigger operasional yang nyata.
3. Tahan promosi `order-management` ke service untuk sekarang, tetapi review ulang segera bila:
   - ada consumer runtime ketiga
   - butuh release cadence terpisah
   - muncul kebutuhan inbound API order yang mandiri
   - SLA checkout/order perlu dipisah secara operasional
4. Review ulang ownership storefront owner bila flow seller mulai dianggap domain core; storage-nya sudah cukup production-like, tetapi boundary organisasinya belum diputuskan sebagai service mandiri.
5. Lanjutkan pemisahan Postgres dari credential-per-boundary ke isolasi fisik/cluster atau minimal network/credential isolation yang lebih kuat.
6. Tambahkan metrics dan tracing yang lebih kaya di atas baseline `x-request-id` dan latency log yang sekarang sudah aktif.
7. Lanjutkan standardisasi release gate production-like lokal agar override environment, smoke test, dan e2e yang benar tidak tersebar sebagai tribal knowledge.

## Use Of This Document

Dokumen ini dipakai sebagai:

- snapshot kondisi arsitektur saat ini
- baseline untuk review arsitektur berikutnya
- referensi saat menilai apakah suatu capability perlu tetap embedded atau dipromosikan menjadi service
