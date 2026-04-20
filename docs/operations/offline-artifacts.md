# Offline Artifacts

Dokumen ini mendefinisikan paket artefak minimum agar stack lokal masih bisa dibawa ke mode semi-offline tanpa bergantung pada internet publik saat hari-H verifikasi.

## Tujuan

- menyediakan archive image Docker yang sudah dibangun sebelumnya
- menyediakan internal registry/cache untuk image container
- menyediakan dependency mirror/cache untuk paket JavaScript

## Artefak Yang Disiapkan

1. Archive image Docker `mono-offline-images.tar`
   Sumber: `bash scripts/prepare-offline-artifacts.sh`
2. Archive PNPM store `pnpm-store.tgz`
   Sumber: `bash scripts/prepare-offline-artifacts.sh`
3. Internal registry dan npm mirror
   Sumber runtime: `infra/offline/docker-compose.yml`

## Cara Menyiapkan

Pada mesin yang masih punya akses dependency upstream:

```sh
pnpm offline:prepare
docker compose -f infra/offline/docker-compose.yml up -d
```

Artefak default ditulis ke `.artifacts/offline/`.

## Cara Menggunakan Pada Host Offline

1. Pindahkan folder `.artifacts/offline/` ke host target.
2. Muat image yang sudah dibundle:

```sh
pnpm offline:load-images
```

3. Jalankan registry/mirror internal bila dibutuhkan:

```sh
docker compose -f infra/offline/docker-compose.yml up -d
```

4. Untuk dependency JavaScript, restore `pnpm-store.tgz` ke store internal lalu gunakan `pnpm fetch/install --offline` dengan `--store-dir` yang sama.

## Cakupan

- Script ini membundel image runtime repo (`web`, `docs`, `merchant-ops-svc`, `checkout-worker`) dan image platform yang dipakai compose (`postgres`, `keycloak`, `minio`, `rabbitmq`, `temporal`, `registry`, `verdaccio`).
- Dependency mirror yang disiapkan saat ini adalah kombinasi PNPM store archive dan Verdaccio untuk cache internal. Ini cukup untuk verifikasi lokal, tetapi belum menggantikan artifact repository enterprise penuh.
- Build artifact harus dibuat saat koneksi upstream masih tersedia. Setelah itu, verifikasi local-production dapat berjalan tanpa pull/prefetch baru selama host target memakai arsip yang sama.
