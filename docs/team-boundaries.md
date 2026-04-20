# Team Boundaries

Dokumen ini menetapkan **siapa yang accountable**, **siapa yang mengerjakan**, dan **siapa yang wajib di-review** ketika perubahan menyentuh boundary tertentu.

Prinsip utamanya:

- Setiap use case harus punya **satu accountable owner**.
- Boundary ini memakai prinsip **Team Topologies**: team type harus jelas, interaction mode harus eksplisit, dan cognitive load tiap tim harus dibatasi.
- Boleh ada tim lain yang ikut mengerjakan, tetapi keputusan akhir tetap berada pada owner boundary.
- `apps/web` bukan berarti otomatis dimiliki satu tim penuh; route composition, auth, merchant ops, dan checkout bisa memiliki owner berbeda.
- Jika perubahan menembus beberapa boundary, PR tetap harus menunjuk satu owner utama dan menandai tim lain sebagai consulted reviewer.

## Team Topologies Lens

| Team | Primary topology | Why |
| --- | --- | --- |
| Customer Experience | Stream-aligned | Mengalir langsung ke stream nilai warga: katalog, seller flow app-local, cart, profile, pencarian, dan journey buyer. |
| Merchant Operations | Stream-aligned | Mengalir ke stream nilai operasional merchant: onboarding policy, category governance, reviewer decisioning. |
| Checkout & Orders | Stream-aligned | Memegang stream nilai order sampai checkout selesai dan order tersimpan. |
| Identity & Access | Complicated-subsystem | OIDC, PKCE, token verification, callback, dan session lifecycle memiliki knowledge khusus yang tidak boleh disebar ke tim feature. |
| Platform Engineering | Platform | Menyediakan self-service path untuk build, CI, runtime, Docker, dan guardrail repo. |
| Trust & Compliance | Enabling | Membantu stream-aligned dan subsystem teams mengambil keputusan yang sesuai control/security/privacy tanpa mengambil ownership feature harian. |
| Shared UI & Docs Shell | Enabling | Membantu tim stream menjaga konsistensi UI dan dokumentasi; tidak boleh berubah menjadi dumping ground logic domain. |

## Interaction Modes

| From | To | Default mode | Expected outcome |
| --- | --- | --- | --- |
| Customer Experience | Identity & Access | `X-as-a-Service` | Customer Experience memakai contract auth yang stabil tanpa memegang internals OIDC/session. |
| Customer Experience | Merchant Operations | `Collaboration` | Flow onboarding merchant atau seller UI yang menyentuh policy operasional dirancang bersama. |
| Customer Experience | Checkout & Orders | `Collaboration` | Perubahan UX checkout yang mengubah behavior order harus dirancang bersama. |
| Merchant Operations | Identity & Access | `Collaboration` | Reviewer role, reviewer-only access, dan authz boundary harus disepakati bersama. |
| Stream-aligned teams | Platform Engineering | `X-as-a-Service` | CI, Compose, lint, dan delivery path dipakai sebagai platform capability, bukan dinegosiasikan ulang per PR. |
| Trust & Compliance | Semua team domain | `Facilitating` | Tim domain tetap owner fitur, compliance membantu decision-making dan evidence. |
| Shared UI & Docs Shell | Customer Experience / stream teams | `Facilitating` | Pola UI dibimbing dan distandardkan tanpa mengambil ownership domain behavior. |

## Cognitive Load Rules

- Customer Experience tidak boleh memikul internals OIDC, token verification, atau session cryptography.
- Identity & Access tidak boleh menjadi owner copy, flow merchant publik, atau interaction detail seller dashboard.
- Merchant Operations tidak boleh menjadi owner katalog publik umum atau profile/cart/search.
- Checkout & Orders tidak boleh menjadi owner layout dan copy generik halaman buyer.
- Platform Engineering tidak boleh menanggung policy bisnis hanya karena perubahan menyentuh infra.
- Trust & Compliance tidak boleh menjadi approval bottleneck untuk perubahan UI biasa yang tidak mengubah control intent.

## Domain Map

| Domain | Classification | Accountable team | Team topology | What this team decides | Repo areas |
| --- | --- | --- | --- | --- | --- |
| Customer Experience | Core domain | Customer Experience | Stream-aligned | UX, route composition, katalog publik, seller-facing page flow, dashboard buyer, pencarian, cart | `apps/web/src/features/storefront/**`, `apps/web/src/features/home/**`, `apps/web/src/features/catalog/**`, `apps/web/src/features/cart/**`, `apps/web/src/features/store-management/**`, `apps/web/src/app/page.tsx`, `apps/web/src/app/merchant/**`, `apps/web/src/app/product/**`, `apps/web/src/app/search/**`, `apps/web/src/app/profile/**`, `apps/web/src/app/buka-toko/**`, `apps/web/src/app/merchants/**`, `apps/web/src/app/categories/**`, `apps/web/src/app/category/**` |
| Identity & Access | Supporting domain | Identity Platform | Complicated-subsystem | Login/register/logout protocol, OIDC flow, callback, session lifecycle, auth cookie/session policy, Keycloak contract | `packages/identity-auth/**`, `apps/web/src/app/api/auth/**`, `infra/keycloak/**` |
| Merchant Operations | Core domain | Merchant Operations | Stream-aligned | Merchant onboarding policy, kategori merchant global, suggestion review, reviewer authorization policy, service contract | `packages/merchant-ops/**`, `packages/merchant-ops-contract/**`, `services/merchant-ops-svc/**`, `apps/web/src/features/merchant-onboarding/**`, `apps/web/src/features/merchant-operations-console/**`, `apps/web/src/app/api/merchant-*/**`, `apps/web/src/app/dashboard/merchant-ops/**` |
| Checkout & Orders | Core domain | Checkout & Orders | Stream-aligned | Checkout orchestration, order persistence, order state transition, checkout API contract | `packages/checkout-orchestration/**`, `packages/order-management/**`, `apps/web/src/features/checkout/**`, `apps/web/src/features/orders/**`, `apps/web/src/app/checkout/**`, `apps/web/src/app/api/orders/**` |
| Shared UI & Docs Shell | Generic enablement domain | Shared UI | Enabling | Design primitives reusable lintas app, bukan logic auth/domain | `packages/ui/**`, `apps/docs/**` |
| Platform Engineering | Generic platform domain | Platform Engineering | Platform | CI/CD, container runtime, repo guardrail, workspace tooling, CODEOWNERS enforcement | `.github/workflows/**`, `.github/CODEOWNERS`, `Dockerfile`, `docker-compose*.yml`, `packages/eslint-config/**`, `packages/typescript-config/**`, `packages/architecture/**`, `turbo.json` |
| Trust & Compliance | Supporting domain | Trust & Compliance | Enabling | Security/privacy control intent, audit evidence, governance wording | `docs/compliance/**`, `SECURITY.md` |

## Accountability Matrix

| Use case / decision | Accountable | Responsible implementation | Consulted | Default Team Topologies interaction |
| --- | --- | --- | --- | --- |
| Login, register, logout | Identity Platform | Identity Platform | Customer Experience | Customer Experience mengonsumsi auth sebagai `X-as-a-Service` |
| Session cookie, session store, expiry, callback validation | Identity Platform | Identity Platform | Platform Engineering, Trust & Compliance | Identity & Access memimpin; Platform dan Compliance hanya `Facilitating` / support |
| Protected route buyer seperti `/dashboard` atau `/checkout` | Customer Experience | Customer Experience | Identity Platform | Customer Experience berkolaborasi ringan, tetapi session source-of-truth tetap dari auth contract |
| Warga membuka toko di `/buka-toko` | Customer Experience | Customer Experience | Identity Platform, Merchant Operations | `Collaboration` bila flow seller mulai menyentuh policy operasional merchant |
| Hanya pemilik toko yang boleh menambahkan produk | Customer Experience | Customer Experience | Identity Platform | Authz memakai contract identity; Customer Experience tidak boleh mengelola session internals |
| Kategori merchant global dan review usulan kategori | Merchant Operations | Merchant Operations | Customer Experience | `Collaboration` saat policy memengaruhi UX onboarding |
| Merchant reviewer console dan reviewer-only endpoints | Merchant Operations | Merchant Operations | Identity Platform, Customer Experience | Merchant Ops dan Identity & Access wajib `Collaboration` untuk reviewer authz |
| Checkout saga, subtotal/ongkir/order creation | Checkout & Orders | Checkout & Orders | Customer Experience | `Collaboration` saat UX checkout mengubah behavior order |
| Docker, Compose, CI, workspace tooling | Platform Engineering | Platform Engineering | Semua domain yang terdampak | Semua domain memanfaatkan platform via `X-as-a-Service` |

## Path-Level Review Rules

- Perubahan di `packages/identity-auth/**`, `apps/web/src/app/api/auth/**`, atau `infra/keycloak/**` wajib di-approve Identity Platform.
- Perubahan di `packages/merchant-ops/**`, `packages/merchant-ops-contract/**`, `services/merchant-ops-svc/**`, `apps/web/src/app/api/merchant-*/**`, atau `apps/web/src/app/dashboard/merchant-ops/**` wajib di-approve Merchant Operations.
- Perubahan di `packages/checkout-orchestration/**`, `packages/order-management/**`, `apps/web/src/app/api/orders/**`, atau `apps/web/src/app/checkout/**` wajib di-approve Checkout & Orders.
- Perubahan di `apps/web/src/features/store-management/**`, `apps/web/src/app/buka-toko/**`, `apps/web/src/features/catalog/**`, `apps/web/src/features/storefront/**`, atau route katalog publik wajib di-approve Customer Experience.
- Perubahan di `packages/ui/**` wajib di-approve Shared UI.
- Perubahan di `.github/workflows/**`, `Dockerfile`, `docker-compose*.yml`, `packages/eslint-config/**`, `packages/typescript-config/**`, atau `turbo.json` wajib di-approve Platform Engineering.
- Perubahan di `docs/compliance/**` atau `SECURITY.md` wajib di-approve Trust & Compliance.

## Working Rules

- Tim feature app **tidak boleh** mengimplementasikan ulang PKCE, token verification, session encryption, atau cookie policy.
- Tim Merchant Operations **tidak boleh** menyimpan policy kategori merchant global di fixture UI publik.
- Tim Customer Experience **boleh** membuat flow seller seperti buka toko dan tambah produk selama boundary itu masih app-local dan tidak mengubah policy operasional Merchant Operations.
- Tim Checkout & Orders **tidak boleh** menyelipkan copy atau interaction decision langsung ke `packages/order-management/**`; keputusan UI tetap milik Customer Experience.
- Platform Engineering **tidak boleh** menjadi owner logika bisnis hanya karena perubahan menyentuh Docker atau CI.
- Enabling team tidak boleh mengambil alih backlog stream-aligned secara permanen; mereka membantu, bukan menjadi owner harian.
- Jika interaction mode berubah dari `X-as-a-Service` menjadi `Collaboration`, perubahan itu harus disengaja dan ditulis di PR karena artinya cognitive load ikut bergeser.

## Escalation Rules

- Bila satu perubahan menyentuh login/register dan UI entry card sekaligus, owner utama adalah Identity Platform untuk perubahan protocol dan Customer Experience untuk perubahan copy/layout. PR harus mencantumkan keduanya.
- Bila satu perubahan menyentuh `/buka-toko` dan reviewer approval merchant resmi, owner utama adalah Merchant Operations bila policy onboarding yang berubah; owner utama adalah Customer Experience bila yang berubah hanya seller UI dan persistence app-local.
- Bila satu perubahan menyentuh checkout page dan order schema, owner utama adalah Checkout & Orders.
- Bila ragu, pilih owner berdasarkan **siapa yang menanggung incident production** jika perubahan itu salah.

## CODEOWNERS Policy

- Ownership formal harus dicerminkan di `.github/CODEOWNERS`.
- Metadata owner, topology, consulted teams, interaction mode, dan cognitive load impact sekarang juga diwajibkan di `.github/pull_request_template.md` dan divalidasi oleh job `boundary-trail` di `.github/workflows/ci.yml`.
- Gunakan slug tim GitHub formal org ini seperti `@jatilawang/customer-experience`, `@jatilawang/identity-platform`, dan `@jatilawang/platform-engineering`, bukan akun personal.
- Jika struktur repo berubah, `docs/team-boundaries.md`, `docs/architecture/team-boundaries.md`, dan `.github/CODEOWNERS` harus diperbarui dalam PR yang sama.
