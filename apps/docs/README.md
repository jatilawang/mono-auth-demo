# Docs App

`apps/docs` adalah portal arsitektur internal untuk workspace ini.

## Tujuan

- Menampilkan operating model hybrid monorepo + microservice
- Menarik source of truth dari `@repo/architecture`
- Menjadi lapisan enablement untuk team boundary, naming convention, dan service catalog

## Prinsip

- Jangan duplikasi data boundary di UI component; taruh di package catalog
- Gunakan app ini untuk dokumentasi operasional yang ingin dilihat cepat oleh engineer baru atau reviewer
