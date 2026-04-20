# Mono Auth Demo

Monorepo Turborepo dengan use case login/register end-to-end di `apps/web`.

Refactor arsitektur saat ini memakai pendekatan hybrid:

- `apps/*` untuk channel app dan BFF
- `packages/*` untuk shared capability dan governance package
- `services/*` disiapkan hanya untuk capability yang benar-benar perlu dipisah secara operasional

Flow yang sekarang aktif:

- `web`: Vite React SPA + Node BFF yang mengarahkan user ke Keycloak untuk login/register
- `keycloak`: identity provider untuk self-registration dan login form
- `temporal`: Temporal development server untuk eksperimen saga pattern dan durable orchestration lintas capability
- `rabbitmq`: broker/event transport eksperimental untuk boundary yang memang membutuhkan flow asynchronous
- `minio`: object storage lokal untuk aset gambar toko dan produk
- `checkout-worker`: worker Temporal yang mengeksekusi saga checkout dan compensation step
- `postgres`: cluster Postgres lokal dengan database logical terpisah untuk Keycloak, Identity Auth session store, Storefront owner metadata, Merchant Ops, dan Order Management
- `docs`: app kedua yang tetap berjalan di monorepo

## Yang diimplementasikan

- Tombol `Login` dan `Register` di `apps/web`
- Redirect ke Keycloak menggunakan OIDC authorization code flow
- Callback server-side di BFF `web` untuk menukar `code` menjadi token
- Verifikasi `id_token` dengan JOSE (`jose`) terhadap issuer, audience, nonce, dan `at_hash`
- PKCE (`S256`) pada authorization code flow
- Session aplikasi BFF-style: cookie hanya menyimpan opaque session ID
- Data session penuh disimpan di server-side session store Postgres pada `packages/identity-auth`
- Session store melakukan purge expired session secara proaktif per interval `AUTH_SESSION_PURGE_INTERVAL_SECONDS` (default `300` detik)
- Header hardening browser baseline aktif di `apps/web` (`CSP`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `nosniff`, `HSTS` saat HTTPS)
- Endpoint auth dan endpoint publik onboarding memiliki rate limiting in-memory per asal request sebagai baseline anti-abuse
- Endpoint POST/PATCH sensitif menerapkan body-size limit dan same-origin guard untuk mutation berbasis session
- Review kategori merchant tidak lagi menerima identitas reviewer dari form klien; reviewer dicatat dari session server/BFF
- `merchant-ops-svc` sekarang menulis audit event persisten untuk submit onboarding, submit usulan kategori, dan keputusan review kategori
- Upload gambar toko/produk owner-local sekarang bisa lewat MinIO melalui BFF `web`
- Protected route `/dashboard`
- Realm import Keycloak via `infra/keycloak/mono-realm.json`
- Artefak governance/security ada di `docs/compliance/iso-27001/`
- Artefak privacy/PIMS ada di `docs/compliance/privacy/`
- Portal arsitektur dan operating model ada di `apps/docs` dan `docs/architecture/`

## Menjalankan dengan Docker Compose

Siapkan `.env` lokal:

```sh
cp .env.example .env
```

Jalankan development stack:

```sh
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build
```

Jalankan production-style stack:

```sh
docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build -d
```

Endpoint default:

- `web`: `http://localhost:3000`
- `docs`: `http://localhost:3001`
- `merchant-ops-svc`: `http://localhost:4001`
- `keycloak`: `http://localhost:8080`
- `minio`: API `http://localhost:9000`, console `http://localhost:9001`
- `temporal`: gRPC `localhost:7233`, UI `http://localhost:8233`
- `rabbitmq`: AMQP `localhost:5672`, management UI `http://localhost:15672`
- `postgres`: `localhost:5432` untuk Keycloak, `identity_auth`, `storefront`, `merchant_ops`, dan `order_management`

Credential admin Keycloak default:

- username: `admin`
- password: `admin`

Credential reviewer Merchant Operations untuk development:

- username: `merchant.ops@example.com`
- password: `merchant-ops-reviewer`

Credential RabbitMQ default untuk development:

- username: `guest`
- password: `guest`

## Use Case

1. Buka `http://localhost:3000`
2. Klik `Register` untuk membuat akun baru di Keycloak
3. Setelah submit, user kembali ke callback `apps/web`
4. App membuat opaque session cookie dan redirect ke `/dashboard`
5. Klik `Logout` untuk menghapus session app dan mengakhiri session Keycloak

## Catatan penting

- `apps/web` **bukan Next.js lagi**. Browser route sekarang dijalankan oleh React Router di SPA, sedangkan auth/callback/session/dashboard data tetap lewat Node BFF internal.
- Jangan menguji keberhasilan login dengan mencari HTML server-rendered di `/dashboard`. Kontrak yang benar untuk runtime sekarang adalah:
  - redirect `/api/auth/login` -> Keycloak
  - callback `/api/auth/callback` -> `/dashboard`
  - state session dibaca dari `/api/session`
  - data buyer dashboard dibaca dari `/api/dashboard`
- `docker-compose.prod.yml` adalah gate verifikasi utama untuk perubahan di `web`, `identity-auth`, `merchant-ops-svc`, `order-management`, dan `checkout-worker`. Banyak kegagalan runtime hanya muncul di jalur ini, bukan di `dev`.
- File `.env` lokal **meng-override** `.env.example`. Bila `.env` Anda masih menyimpan nilai lama seperti credential database yang usang, secret placeholder, atau token internal placeholder, stack production-style akan gagal walaupun `.env.example` sudah benar.
- Untuk verifikasi production-style lokal, pastikan override yang dipakai lolos guardrail production, misalnya:

```sh
bash scripts/with-local-production-env.sh \
  docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build web keycloak postgres minio
```

- `.dockerignore` sekarang harus tetap kecil dan tidak boleh lagi membawa cache lokal besar seperti `.pnpm-store`, `.turbo`, `.cache`, atau metadata editor ke build context Docker.
- Realm import hanya dilakukan saat realm belum ada di volume Keycloak.
- Jika mengubah `infra/keycloak/mono-realm.json`, hapus volume Keycloak lama lalu start ulang compose.
- Jika Anda sudah punya volume Postgres lama dari setup shared-credential sebelumnya, hapus volume Postgres lama atau bootstrap ulang role database agar credential admin/app per-boundary yang baru benar-benar terbentuk.
- Nilai di `.env.example` hanya aman untuk development lokal.
- Service `temporal` saat ini memakai Temporal development server berbasis image resmi `temporalio/temporal`, jadi cocok untuk local demo saga pattern, bukan deployment orchestration production.
- Checkout bisa dijalankan lewat workflow Temporal bila `TEMPORAL_ENABLED=true`. Route API `web` menunggu hasil workflow, sedangkan activity saga dieksekusi oleh service `checkout-worker`.
- Session auth sekarang sudah Postgres-backed lewat boundary `identity_auth`, jadi jalur production-like tidak lagi bergantung pada filesystem host untuk opaque session ID.
- `packages/identity-auth` adalah boundary capability auth saat ini. Ekstrak ke `services/identity-svc` hanya bila ada kebutuhan operasional nyata.
- `packages/order-management` sekarang sudah Postgres-backed dan dipakai oleh `web` serta `checkout-worker`, tetapi tetap dipertahankan sebagai embedded/shared capability untuk sekarang. Ini adalah candidate terdekat untuk promosi menjadi service bila consumer, SLA, atau release cadence-nya mulai terpisah.
- `merchant-ops-svc` memakai token internal `MERCHANT_OPS_SERVICE_AUTH_TOKEN` untuk semua endpoint bisnis. Hanya `healthz` yang tetap terbuka untuk readiness probe.
- `merchant-ops-svc` dan `order-management` tidak lagi mengeksekusi DDL inline di code path bisnis; startup runtime menjalankan migration eksplisit terlebih dahulu.
- Compose sekarang juga menjalankan bootstrap Postgres idempotent untuk memastikan database, role, dan credential app per-boundary (`keycloak`, `identity_auth`, `storefront`, `merchant_ops`, `order_management`) tetap ada walaupun volume Postgres lama sudah pernah terinisialisasi.
- Boundary merchant ops dibagi dua scope eksplisit: `public-onboarding` untuk katalog dan submit onboarding, `internal-review` untuk queue review dan keputusan operasional. Endpoint internal di `apps/web` juga mewajibkan session sebelum meneruskan request ke service.
- Endpoint internal merchant ops di `apps/web` sekarang juga mewajibkan role `MERCHANT_OPS_REVIEWER_ROLE` (default `merchant-ops-reviewer`). User development `merchant.ops@example.com` sudah disiapkan di realm import dengan role tersebut.
- Boundary `merchant-ops-svc` divalidasi oleh smoke test `pnpm e2e:merchant-ops-service`, yang mengeksekusi health check, create application, create suggestion, review suggestion, lalu memverifikasi kategori baru muncul di katalog.
- Boundary authz BFF merchant ops bisa diverifikasi dari runtime `web` dengan `docker compose -f docker-compose.yml -f docker-compose.prod.yml exec -T web pnpm e2e:merchant-ops-web-authz`.
- `merchant-ops-svc` sudah event-ready di sisi publisher melalui outbox Postgres + RabbitMQ, tetapi repository ini belum boleh di-claim sebagai event-driven architecture penuh karena consumer boundary yang solid belum aktif di sisi lain.
- Decision record untuk boundary reviewer merchant ops ada di [docs/architecture/adr/0001-merchant-ops-reviewer-authorization-boundary.md](/home/irpan/Projects/dev/webdev/sandbox/mono/docs/architecture/adr/0001-merchant-ops-reviewer-authorization-boundary.md).
- Runtime `checkout-worker` production-style sekarang diverifikasi oleh `pnpm e2e:checkout-worker-runtime` dan keputusan packaging-nya dicatat di [docs/architecture/adr/0002-checkout-worker-runtime-packaging.md](/home/irpan/Projects/dev/webdev/sandbox/mono/docs/architecture/adr/0002-checkout-worker-runtime-packaging.md).
- `apps/web`, `merchant-ops-svc`, dan `checkout-worker` sekarang mempropagasikan `x-request-id` dan menulis latency log terstruktur sebagai baseline correlation/metrics.
- `merchant-ops-svc` sekarang juga menyimpan audit event terstruktur di tabel `merchant_ops.audit_events` untuk perubahan operasional yang sensitif.
- Boundary publik `merchant-ops-svc` menolak request onboarding yang melebihi body limit atau rate limit yang dikonfigurasi.
- Runtime `web` menolak mutation cross-origin untuk endpoint berbasis session dan membatasi ukuran payload request.
- Metadata toko/produk owner-local sekarang juga sudah dipindah ke Postgres boundary `storefront`, sedangkan aset gambar yang diunggah lewat dashboard owner disimpan di MinIO dan disajikan kembali lewat route BFF `/api/assets/*`.
- Session/auth secret dan service token development placeholder sekarang dipaksa gagal saat dipakai di production config; koneksi Postgres non-local juga diwajibkan memakai SSL mode `require` di production path yang relevan.
- Host internal Docker Compose satu label seperti `postgres`, `merchant-ops-svc`, dan `keycloak` diperlakukan sebagai network internal lokal untuk guardrail production lokal. Jangan melemahkan rule ini untuk host remote yang benar-benar berada di luar network internal.
- Flow toko warga dan penambahan produk owner-local di `apps/web` masih berstatus domain ringan milik channel `web`, tetapi persistence metadata-nya tidak lagi file-based. Review berikutnya adalah apakah flow ini tetap local-channel capability atau perlu dipromosikan ke service/domain yang lebih resmi saat scope seller bertambah.
- Artefak offline resmi sekarang ada di [docs/operations/offline-artifacts.md](/home/irpan/Projects/dev/webdev/sandbox/mono/docs/operations/offline-artifacts.md), dengan helper `pnpm offline:prepare`, `pnpm offline:load-images`, dan stack registry/mirror di `infra/offline/docker-compose.yml`.
- Keputusan mempertahankan `order-management` sebagai capability embedded untuk saat ini dicatat di [docs/architecture/adr/0008-keep-order-management-embedded-until-third-runtime-or-independent-sla.md](/home/irpan/Projects/dev/webdev/sandbox/mono/docs/architecture/adr/0008-keep-order-management-embedded-until-third-runtime-or-independent-sla.md).
- Lihat `docs/architecture/hybrid-operating-model.md`, `docs/architecture/team-boundaries.md`, `docs/architecture/naming-conventions.md`, dan `docs/architecture/current-state-assessment.md` untuk aturan scaling repo dan assessment kondisi arsitektur saat ini.
- Keputusan migrasi `apps/web` ke Vite SPA + Node BFF dicatat di [docs/architecture/adr/0006-web-channel-runtime-is-vite-spa-plus-node-bff.md](/home/irpan/Projects/dev/webdev/sandbox/mono/docs/architecture/adr/0006-web-channel-runtime-is-vite-spa-plus-node-bff.md).
- Guardrail production-like verification yang lahir dari migrasi ini dilanjutkan di [docs/architecture/adr/0007-standardize-production-like-local-verification-and-release-gate.md](/home/irpan/Projects/dev/webdev/sandbox/mono/docs/architecture/adr/0007-standardize-production-like-local-verification-and-release-gate.md).

## Delivery controls

- GitHub Actions ada di [.github/workflows/ci.yml](/home/irpan/Projects/dev/webdev/sandbox/mono/.github/workflows/ci.yml)
- Kontrol yang dijalankan: `lint`, `check-types`, `build`, e2e login flow dengan Compose, dependency audit, image scan, dan config scan
- Script e2e login lokal: `pnpm e2e:auth-login`
- Script smoke merchant ops lokal: `pnpm e2e:merchant-ops-service`
- Script smoke storefront asset upload lokal: `pnpm e2e:storefront-assets`
- Script smoke runtime checkout worker: `pnpm e2e:checkout-worker-runtime`
- Helper env production-like lokal: `bash scripts/with-local-production-env.sh <command>`
- Script auth e2e sekarang memverifikasi kontrak SPA+BFF: redirect auth, opaque session cookie, `/api/session`, `/api/dashboard`, dan invalidasi session setelah logout.
- Script storefront asset e2e memverifikasi login OIDC, upload aset ke MinIO via BFF, fetch balik aset dari `/api/assets/*`, lalu pemakaian URL hasil upload saat buka toko dan tambah produk.

## Team boundaries

- Boundary tim dan domain map ada di [docs/team-boundaries.md](/home/irpan/Projects/dev/webdev/sandbox/mono/docs/team-boundaries.md) dan [docs/architecture/team-boundaries.md](/home/irpan/Projects/dev/webdev/sandbox/mono/docs/architecture/team-boundaries.md)
- Kedua dokumen itu sekarang juga memetakan ownership untuk use case `login/register`, `buka toko warga`, `hanya pemilik toko yang boleh menambahkan produk`, `merchant reviewer`, dan `checkout/order`, sekaligus memakai prinsip Team Topologies: `stream-aligned`, `complicated-subsystem`, `platform`, `enabling`, interaction mode, dan guardrail cognitive load
- Auto-review ownership diatur lewat [.github/CODEOWNERS](/home/irpan/Projects/dev/webdev/sandbox/mono/.github/CODEOWNERS)
- PR juga sekarang dipaksa mengisi owner utama, team topology, consulted teams, interaction mode, dan cognitive load impact lewat template PR + job CI `boundary-trail`
- `CODEOWNERS` sudah dipetakan ke tim GitHub org `jatilawang`; lihat [docs/operations/github-bootstrap.md](/home/irpan/Projects/dev/webdev/sandbox/mono/docs/operations/github-bootstrap.md) untuk struktur team topology dan permission repo
