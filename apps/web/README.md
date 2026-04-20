# Web App

`apps/web` adalah channel app/BFF untuk user-facing authentication journey.

## Boundary

- Owns page composition React Router, Vite client bundle, dan Node BFF route yang channel-specific
- Mengonsumsi capability auth dari `@repo/identity-auth`
- Tidak menyimpan OIDC/session logic berat langsung di route/page entrypoint atau `src/features`
- Menjadi boundary resmi untuk redirect auth, callback auth, session lookup, dashboard buyer, dan proxy/internal route merchant ops yang channel-specific

## Placement rule

- `src/app` menyimpan route entrypoint dan API handler internal yang dikonsumsi server `src/server`
- `src/server` menangani bootstrap HTTP runtime, security header, static asset serving, dan dispatch API
- `src/main.tsx` dan `src/router.tsx` adalah entrypoint browser dan kontrak route SPA; jangan memindahkan routing browser kembali ke runtime server/framework tanpa ADR
- `src/features` adalah boundary utama untuk UI, client state, dan helper yang dimiliki Customer Experience
- `src/config` hanya menyimpan metadata, constant, dan model navigasi yang aman untuk app composition
- Logic identity server-side berada di package domain agar siap diekstrak saat dibutuhkan
- Compatibility shim `next/link` dan `next/navigation` hanya toleransi transisi. Jangan menambah dependensi Next.js baru ke code path `web`.

## Current feature boundaries

- `src/features/storefront`: shell navigasi dan entrypoint experience untuk katalog
- `src/features/catalog`: presentational component katalog seperti `ProductCard`
- `src/features/cart`: cart state, provider, dan interaksi add-to-cart
- `src/features/home`: komposisi landing page channel
- `src/features/merchant-onboarding`: interaction layer untuk pendaftaran merchant yang mengonsumsi contract `@repo/merchant-ops-contract`

## Guardrails

- Import dari `@/components`, `@/context`, dan `@/hooks` diblokir oleh ESLint untuk mencegah folder generik tanpa owner
- Feature slice tidak boleh mengimpor `@repo/identity-auth/server` langsung; capability auth tetap dikonsumsi dari route/API composition
- Jangan reintroduce dependency `next/server`, `next/headers`, atau asumsi framework-specific lain ke `packages/identity-auth`. Package auth harus tetap berbasis `Request`/`Response` standar.
- Jangan menulis e2e auth yang mengasumsikan `/dashboard` mengandung HTML server-rendered tertentu. Untuk runtime saat ini, validasi auth dilakukan lewat redirect auth dan API seperti `/api/session` dan `/api/dashboard`.
- Untuk stack production-style lokal, `apps/web` mengharapkan auth session store di Postgres (`AUTH_PG*`) dan storefront owner metadata di Postgres (`STOREFRONT_PG*`), bukan filesystem host.
- Bila endpoint BFF memanggil service internal di network Compose, host satu label seperti `merchant-ops-svc` adalah host internal yang valid. Jangan memaksa HTTPS/SSL hanya karena hostname itu bukan `localhost`.
