# ADR-0009: Prepare Offline Verification Artifacts And Internal Mirrors

- Status: Implemented
- Date: 2026-04-20
- Owners: Platform Engineering, Identity & Access, Checkout & Orders

## Context

Setelah stack production-like lokal menjadi release gate nyata, repo masih punya satu gap operasional:

- verifikasi masih terlalu bergantung pada internet publik saat hari-H
- image runner runtime utama harus dipull atau dibangun ulang dengan dependency upstream yang masih tersedia
- PNPM dependency graph belum punya paket artefak resmi untuk dibawa ke host semi-offline
- belum ada internal registry/cache minimum yang bisa dipakai sebagai fallback lokal

Untuk target local-production yang lebih repeatable, tim butuh baseline artefak offline yang eksplisit, bukan asumsi bahwa koneksi publik selalu tersedia.

## Decision

Kami menetapkan bahwa repo harus menyediakan paket artefak offline minimum untuk verifikasi production-like lokal.

Keputusan implementasinya:

1. Repo menyediakan script resmi untuk menyiapkan arsip image dan dependency store:
   - `scripts/prepare-offline-artifacts.sh`
   - `scripts/load-offline-images.sh`
2. Artefak offline minimum yang dihasilkan adalah:
   - archive image Docker runtime repo dan dependency platform
   - archive PNPM store untuk restore/install offline
   - manifest sederhana agar isi bundle bisa diaudit
3. Repo menyediakan stack internal mirror/cache ringan di `infra/offline/docker-compose.yml` yang menjalankan:
   - `registry:2` untuk image cache/internal registry
   - `verdaccio` untuk npm mirror/cache internal
4. Dokumentasi operasional untuk paket offline ini disimpan di `docs/operations/offline-artifacts.md`.
5. Scope keputusan ini dibatasi pada verification readiness dan local-production survivability, bukan artifact repository enterprise penuh.

## Consequences

Konsekuensi positif:

- tim punya jalur semi-offline yang repeatable untuk verifikasi production-like
- build/runtime image utama bisa dibawa sebagai bundle, bukan disusun ulang dari chat history
- dependency mirror/cache sekarang punya baseline yang eksplisit dan terdokumentasi

Tradeoff yang diterima:

- bundle offline tetap harus dibuat saat upstream masih tersedia
- image archive dan PNPM store akan menambah footprint penyimpanan lokal
- Verdaccio + registry lokal hanya menyelesaikan baseline cache/mirror, belum policy enterprise seperti retention, signing, atau provenance enforcement penuh

## Evidence

Implementasi utama:

- `scripts/prepare-offline-artifacts.sh`
- `scripts/load-offline-images.sh`
- `infra/offline/docker-compose.yml`
- `infra/offline/verdaccio/config.yaml`
- `docs/operations/offline-artifacts.md`
- `package.json`

Verification yang sudah dijalankan:

- `bash -n scripts/prepare-offline-artifacts.sh`
- `bash -n scripts/load-offline-images.sh`
- `docker compose -f infra/offline/docker-compose.yml config`

## Follow-up

Status tindak lanjut yang masih terbuka:

| Item | Status | Notes |
| --- | --- | --- |
| Uji restore bundle offline pada host bersih yang benar-benar tanpa akses upstream | Planned | Verifikasi saat ini masih pada level script/config dan bundle generation path. |
| Tentukan freshness policy dan rotasi artefak offline | Planned | Misalnya TTL image bundle, cadence refresh, dan ownership update. |
| Evaluasi signing/provenance enforcement untuk bundle offline | Planned | Relevan bila artefak ini naik status dari local fallback ke release evidence formal. |

## Review Trigger

ADR ini harus direview ulang bila:

- release gate mulai mengharuskan operasi semi-offline sebagai baseline resmi
- artifact repository enterprise atau registry internal permanen mulai tersedia
- kebutuhan provenance/signing untuk image dan dependency bundle menjadi kontrol wajib
