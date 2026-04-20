# Team Boundaries

Dokumen ini adalah versi operasional dari boundary tim. Fokusnya bukan teori domain semata, tetapi **siapa yang memegang keputusan**, **mode interaksi antar tim**, dan **bagaimana cognitive load dibatasi** sesuai prinsip Team Topologies.

## Aturan Dasar

- Setiap boundary punya satu **accountable owner**.
- Setiap tim harus punya **primary team topology** yang jelas.
- Interaction mode default antar tim harus eksplisit: `Collaboration`, `X-as-a-Service`, atau `Facilitating`.
- Route `apps/web/src/app/**` adalah area composition. Ownership-nya mengikuti capability yang dirangkai di route tersebut, bukan otomatis milik satu tim.
- Perubahan yang mengubah behavior lintas boundary harus menyebut owner utama di deskripsi PR.

## Team Topologies Mapping

| Team | Team topology | Primary responsibility | Why this topology fits |
| --- | --- | --- | --- |
| Customer Experience | Stream-aligned | Journey buyer dan seller di web | Tim ini paling dekat ke stream nilai warga dan pelaku usaha di channel `web`. |
| Merchant Operations | Stream-aligned | Governance merchant, category review, reviewer workflow | Tim ini menangani aliran kerja operasional merchant sebagai stream bisnis tersendiri. |
| Checkout & Orders | Stream-aligned | Checkout, order creation, orchestration, persistence | Tim ini bertanggung jawab langsung pada hasil bisnis order berhasil tercipta. |
| Identity & Access | Complicated-subsystem | OIDC, PKCE, callback, token/session lifecycle | Knowledge auth terlalu spesifik untuk disebar ke stream teams. |
| Platform Engineering | Platform | CI, Docker, Compose, tooling, guardrail | Tim ini menyediakan internal platform yang dipakai tim lain secara self-service. |
| Trust & Compliance | Enabling | Security/privacy guidance, evidence, governance wording | Tujuannya mengurangi friction dan membantu tim lain mengambil keputusan yang benar. |
| Shared UI & Docs Shell | Enabling | Konsistensi UI primitives dan shell dokumentasi | Tim ini membantu standardisasi tanpa menjadi owner domain business logic. |

## Interaction Modes

| Consumer | Provider | Interaction mode | Practical rule |
| --- | --- | --- | --- |
| Customer Experience | Identity & Access | `X-as-a-Service` | CX mengonsumsi auth contract; tidak membongkar internals auth. |
| Customer Experience | Platform Engineering | `X-as-a-Service` | CI, Docker, lint, dan workspace tooling dipakai sebagai platform capability. |
| Merchant Operations | Platform Engineering | `X-as-a-Service` | Service runtime, CI, packaging, dan delivery path mengikuti platform lane. |
| Checkout & Orders | Platform Engineering | `X-as-a-Service` | Worker/orchestration/pipeline memakai platform capability yang stabil. |
| Customer Experience | Merchant Operations | `Collaboration` | Bila seller/onboarding flow menyentuh policy operasional merchant, desain dilakukan bersama. |
| Merchant Operations | Identity & Access | `Collaboration` | Reviewer authorization dan role boundary harus dirancang bersama. |
| Customer Experience | Checkout & Orders | `Collaboration` | Perubahan UX checkout yang mengubah subtotal/order behavior wajib dirancang bersama. |
| Trust & Compliance | Semua team domain | `Facilitating` | Compliance membantu control decision dan evidence, bukan menjadi owner fitur. |
| Shared UI & Docs Shell | Stream-aligned teams | `Facilitating` | Tim domain tetap owner behavior; Shared UI membantu pattern dan konsistensi. |

## Boundary Per Tim

### Customer Experience

- Team topology: `Stream-aligned`
- Owns:
  - `apps/web/src/features/storefront/**`
  - `apps/web/src/features/home/**`
  - `apps/web/src/features/catalog/**`
  - `apps/web/src/features/cart/**`
  - `apps/web/src/features/store-management/**`
  - `apps/web/src/app/page.tsx`
  - `apps/web/src/app/buka-toko/**`
  - `apps/web/src/app/merchant/**`
  - `apps/web/src/app/product/**`
  - `apps/web/src/app/search/**`
  - `apps/web/src/app/profile/**`
  - `apps/web/src/app/merchants/**`
  - `apps/web/src/app/categories/**`
  - `apps/web/src/app/category/**`
- Accountable untuk:
  - route composition
  - page flow
  - copy dan interaction
  - seller flow app-local seperti `buka-toko`
  - authz app-layer “pemilik toko saja yang boleh tambah produk”
- Tidak menjadi owner:
  - PKCE/OIDC internals
  - session encryption/cookie policy
  - policy kategori merchant global
  - order schema source-of-truth

### Identity & Access

- Team topology: `Complicated-subsystem`
- Owns:
  - `packages/identity-auth/**`
  - `apps/web/src/app/api/auth/**`
  - `infra/keycloak/**`
- Accountable untuk:
  - login/register/logout
  - authorization code flow
  - PKCE, nonce, state validation
  - callback exchange
  - session lifecycle
  - cookie/session security policy
- Tidak menjadi owner:
  - copy halaman login/register
  - dashboard buyer
  - seller UX

### Merchant Operations

- Team topology: `Stream-aligned`
- Owns:
  - `packages/merchant-ops/**`
  - `packages/merchant-ops-contract/**`
  - `services/merchant-ops-svc/**`
  - `apps/web/src/features/merchant-onboarding/**`
  - `apps/web/src/features/merchant-operations-console/**`
  - `apps/web/src/app/api/merchant-*/**`
  - `apps/web/src/app/dashboard/merchant-ops/**`
- Accountable untuk:
  - fixed catalog kategori merchant
  - workflow usulan kategori
  - reviewer queue
  - review SLA
  - scope `public-onboarding` vs `internal-review`
- Tidak menjadi owner:
  - katalog publik umum untuk buyer
  - cart/profile/search
  - seller dashboard app-local yang belum menjadi operational merchant flow resmi

### Checkout & Orders

- Team topology: `Stream-aligned`
- Owns:
  - `packages/checkout-orchestration/**`
  - `packages/order-management/**`
  - `apps/web/src/features/checkout/**`
  - `apps/web/src/features/orders/**`
  - `apps/web/src/app/checkout/**`
  - `apps/web/src/app/api/orders/**`
- Accountable untuk:
  - payload checkout
  - orchestration/fallback
  - order persistence
  - subtotal, shipping fee, total
  - order lifecycle
- Tidak menjadi owner:
  - generic buyer page copy
  - katalog merchant
  - auth/session internals

### Shared UI & Docs Shell

- Team topology: `Enabling`
- Owns `packages/ui/**` dan `apps/docs/**`.
- Bertugas membantu standardisasi visual dan shell dokumentasi.
- Tidak boleh menjadi tempat menaruh auth logic, checkout logic, atau domain behavior karena itu akan menaikkan cognitive load lintas tim.

### Platform Engineering

- Team topology: `Platform`
- Owns:
  - `.github/workflows/**`
  - `.github/CODEOWNERS`
  - `Dockerfile`
  - `docker-compose*.yml`
  - `packages/eslint-config/**`
  - `packages/typescript-config/**`
  - `packages/architecture/**`
  - `turbo.json`
- Bertugas menyediakan golden path untuk build, lint, test, packaging, dan runtime.
- Tidak boleh menjadi owner policy bisnis hanya karena perubahan menyentuh infra atau pipeline.

### Trust & Compliance

- Team topology: `Enabling`
- Owns `docs/compliance/**` dan `SECURITY.md`.
- Bertugas membantu tim lain memenuhi control intent, evidence, dan governance.
- Tidak boleh menjadi owner feature backlog harian.

## Ownership Per Use Case

| Use case | Accountable | Responsible | Consulted | Team Topologies note |
| --- | --- | --- | --- | --- |
| Login / register / logout | Identity & Access | Identity & Access | Customer Experience | Stream team mengonsumsi auth via `X-as-a-Service`. |
| Session callback, cookie, expiry | Identity & Access | Identity & Access | Platform Engineering, Trust & Compliance | Identity tetap owner; Platform dan Compliance membantu. |
| Redirect ke dashboard/checkout setelah login | Customer Experience | Customer Experience | Identity & Access | Collaboration tipis, source-of-truth session tetap di auth subsystem. |
| Warga membuka toko di `/buka-toko` | Customer Experience | Customer Experience | Identity & Access, Merchant Operations | Collaboration diperlukan bila flow seller mulai memengaruhi merchant policy resmi. |
| Produk hanya boleh ditambah pemilik toko | Customer Experience | Customer Experience | Identity & Access | Enforcement boleh di app layer, tetapi identity key tetap berasal dari auth contract. |
| Kategori merchant global | Merchant Operations | Merchant Operations | Customer Experience | Ini bukan keputusan tim UI. |
| Review usulan kategori merchant | Merchant Operations | Merchant Operations | Identity & Access | Reviewer authorization tetap membutuhkan collaboration. |
| Checkout dan pembuatan order | Checkout & Orders | Checkout & Orders | Customer Experience | UX checkout dan domain order harus bergerak bersama. |
| Container stack, workflow CI, dan CODEOWNERS | Platform Engineering | Platform Engineering | Semua owner yang terdampak | Tim domain diharapkan memakai platform path yang tersedia. |

## Review Triggers

- Perubahan pada auth protocol atau session lifecycle: wajib review Identity & Access.
- Perubahan pada store opening flow `/buka-toko` atau product publishing app-local: wajib review Customer Experience.
- Perubahan pada policy kategori merchant, reviewer console, atau service `merchant-ops-svc`: wajib review Merchant Operations.
- Perubahan pada checkout payload, worker/orchestration, atau order repository: wajib review Checkout & Orders.
- Perubahan pada Docker/Compose/CI/turbo/lint presets: wajib review Platform Engineering.
- Perubahan pada dokumen evidence atau control statement: wajib review Trust & Compliance.

## Cognitive Load Guardrails

- Stream-aligned teams hanya memegang complexity yang memang mendekatkan mereka ke outcome bisnisnya.
- Jika sebuah stream team harus memahami OIDC internals, callback security, dan session crypto untuk bergerak, boundary sudah bocor.
- Jika Platform Engineering harus memahami policy merchant atau order behavior untuk merge perubahan kecil, golden path platform belum cukup baik.
- Jika enabling teams mulai menjadi owner permanen pekerjaan delivery sehari-hari, interaction mode sudah salah.
- Jika suatu area repo tidak bisa dipetakan ke satu team topology dan satu owner utama, area itu belum siap dipertahankan jangka panjang.

## Hubungan Dengan CODEOWNERS

- Dokumen ini harus sinkron dengan `.github/CODEOWNERS`.
- PR template dan workflow CI sekarang juga memaksa author menyatakan owner utama, team topology, consulted teams, interaction mode, dan cognitive load impact.
- Jika ada domain baru seperti seller runtime terpisah atau order service mandiri, boundary dokumen dan CODEOWNERS harus berubah bersamaan.
- Placeholder team slug di CODEOWNERS harus diganti sebelum mekanisme approval formal diaktifkan.
