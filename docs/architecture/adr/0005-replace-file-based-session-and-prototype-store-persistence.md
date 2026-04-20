# ADR-0005: Replace File-Based Session and Prototype Store Persistence

- Status: Implemented
- Date: 2026-04-19
- Owners: Identity & Access, Customer Experience, Platform Engineering, Trust & Compliance

## Context

Repository ini sebelumnya memiliki dua persistence pattern sementara:

- `packages/identity-auth` menyimpan server-side session di file store lokal
- `apps/web/src/features/catalog/server/storefront.ts` menyimpan prototype store owner dan product owner-local di file JSON lokal

Pattern tersebut sekarang sudah dipensiunkan. Sebelum migrasi dilakukan, file-based state membawa keterbatasan berikut:

- tidak cocok untuk multi-instance runtime
- retention dan deletion evidence sulit dibuat konsisten
- restore, backup, dan TTL enforcement tidak native
- operational blast radius masih bergantung pada filesystem host
- storefront prototype berpotensi naik status tanpa storage model yang layak audit

## Decision

Kami menetapkan bahwa file-based persistence dipensiunkan untuk runtime yang ingin dianggap production-like atau menjadi evidence compliance yang serius.

Implementasi yang dipilih:

1. Session store dipindah ke Postgres boundary `identity_auth` dengan cleanup terjadwal yang dapat diaudit.
2. Storefront owner metadata dipindah ke Postgres boundary `storefront`, sedangkan aset binernya disimpan di MinIO.
3. Runtime `web` production-like tidak lagi memakai filesystem host sebagai source-of-truth untuk session atau metadata storefront.
4. Review berikutnya berpindah dari isu filesystem ke isu ownership, retention, deletion, backup, dan restore.

## Consequences

Konsekuensi positif yang diharapkan:

- session handling lebih cocok untuk scale-out runtime
- retention/deletion evidence menjadi lebih kuat
- storefront owner flow tidak lagi bergantung pada filesystem host

Tradeoff yang diterima:

- ada biaya migrasi dan operational dependency Postgres/Object Storage baru
- domain ownership storefront tetap perlu dipertegas walaupun storage final awal sudah dipilih
- perubahan ini menyentuh auth boundary, experience boundary, dan release gate lokal sekaligus

## Candidate Directions

Pilihan yang layak dievaluasi:

1. Postgres dipilih untuk session store karena auditability, keseragaman operasional, dan dependency yang sudah ada.
2. Postgres + MinIO dipilih untuk storefront owner capability yang tetap dipertahankan di boundary `web`.

## Follow-up

| Item | Status | Notes |
| --- | --- | --- |
| Putuskan target persistence untuk auth session | Completed | Postgres `identity_auth` dipilih. |
| Putuskan apakah storefront owner flow tetap dipertahankan sebagai domain | Completed | Tetap channel-owned di `web`, metadata ke Postgres `storefront`, aset ke MinIO. |
| Buat migration plan dan rollback plan | Completed | Dilaksanakan lewat migration runner `identity-auth` dan `web`. |
| Sinkronkan retention/deletion standard dan DSR workflow setelah storage baru dipilih | Open | Dibutuhkan untuk baseline 27701. |

Backlog operasional untuk ADR ini:

- [Implementation Backlog - Track B](../implementation-backlog.md#track-b-adr-0005-replace-file-based-session-and-prototype-store-persistence)
- [Decision Memo B1](../decision-memos/b1-session-store-target-options.md)

## Review Trigger

ADR ini harus direview ulang bila:

- runtime auth atau web mulai horizontal scale
- storefront owner flow naik prioritas menjadi domain core
- ada requirement restore/backup evidence yang perlu memisahkan cluster, retention, atau ownership lebih jauh
