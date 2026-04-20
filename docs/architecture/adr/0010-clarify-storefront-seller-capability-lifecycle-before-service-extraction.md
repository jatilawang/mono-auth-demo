# ADR-0010: Clarify Storefront Seller Capability Lifecycle Before Service Extraction

- Status: Proposed
- Date: 2026-04-20
- Owners: Customer Experience, Platform Engineering, Trust & Compliance

## Context

Flow seller/storefront owner di `apps/web` sudah berubah signifikan:

- metadata toko dan produk owner-local tidak lagi file-based; sekarang Postgres-backed
- aset gambar owner-local sudah disimpan di MinIO
- release gate production-like sudah memverifikasi login, upload aset, buka toko, dan tambah produk secara end-to-end

Artinya problem storage sudah diselesaikan. Namun ada keputusan berikutnya yang belum final:

- apakah capability ini tetap dipertahankan sebagai channel-owned capability di `web`
- kapan capability ini cukup besar untuk dipromosikan ke service/domain mandiri
- data lifecycle apa yang wajib ditambahkan bila flow seller ini naik dari capability lokal menjadi domain operasional yang lebih serius

Tanpa ADR lanjutan, ada risiko capability seller tumbuh diam-diam tanpa trigger ekstraksi, ownership, atau kontrol lifecycle yang eksplisit.

## Decision

Kami mengusulkan bahwa storefront seller capability tetap berada di boundary `apps/web` untuk saat ini, tetapi promotion trigger dan tindak lanjut lifecycle-nya harus dibuat eksplisit.

Arah keputusan yang diusulkan:

1. Capability seller tetap channel-owned selama:
   - consumer runtime masih tunggal
   - perubahan masih sehat bila dikirim atomik bersama `web`
   - operability boundary terpisah belum diperlukan
2. Review promosi ke service atau boundary mandiri wajib dipicu bila salah satu kondisi berikut muncul:
   - ada consumer runtime kedua selain `web`
   - seller workflow membutuhkan release cadence atau SLA terpisah
   - muncul approval/review workflow seller yang lebih kaya dari local-owner self-service
   - data lifecycle, retention, backup/restore, atau access control seller butuh policy yang berbeda dari channel `web`
3. Setelah storage migration selesai, tindak lanjut prioritas bukan lagi “pindah dari file store”, tetapi:
   - lifecycle data
   - restore/backfill path
   - ownership organisasi
   - extraction trigger

## Consequences

Konsekuensi positif yang diharapkan:

- capability seller tidak lagi tumbuh tanpa guardrail boundary
- tim punya trigger yang jelas untuk kapan harus berhenti menambah scope di `web`
- tindak lanjut pasca-storage migration menjadi lebih fokus dan bisa diaudit

Tradeoff yang diterima:

- untuk sementara capability seller tetap berbagi deploy cadence dengan `web`
- beberapa kebutuhan operasional seller mungkin masih ditangani secara pragmatis di boundary channel

## Candidate Follow-up

Tindak lanjut yang layak dievaluasi:

1. definisikan retention/backup/restore baseline untuk database `storefront` dan object store MinIO
2. tentukan apakah seller flow membutuhkan review/audit boundary sendiri
3. tetapkan extraction trigger yang lebih formal bila consumer atau operational profile bertambah

## Follow-up

| Item | Status | Notes |
| --- | --- | --- |
| Putuskan baseline retention, backup, dan restore untuk `storefront` + MinIO | Open | Storage sudah production-like, lifecycle-nya belum final. |
| Tentukan apakah seller capability butuh review/audit boundary operasional tersendiri | Open | Relevan bila self-service seller berkembang menjadi operasi internal/managed. |
| Definisikan trigger resmi promosi ke service/domain mandiri | Open | Minimal consumer kedua, cadence/SLA terpisah, atau workflow seller yang lebih kompleks. |

## Review Trigger

ADR ini harus direview ulang bila:

- ada runtime consumer kedua untuk data/storefront seller
- seller workflow butuh release cadence atau SLA terpisah
- retention/backup/restore requirement seller menjadi kontrol wajib
- capability seller dipindahkan keluar dari `apps/web`
