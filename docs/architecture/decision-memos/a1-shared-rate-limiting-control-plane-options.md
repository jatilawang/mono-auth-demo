# Decision Memo A1: Shared Rate Limiting Control Plane Options

- Date: 2026-04-19
- Backlog item: [Implementation Backlog - Workstream A1](../implementation-backlog.md#workstream-a1-pilih-control-plane)
- Related ADRs:
  - [ADR-0003](../adr/0003-trust-boundary-hardening-for-public-writes-and-review-auditability.md)
  - [ADR-0004](../adr/0004-centralized-abuse-protection-and-shared-rate-limiting.md)

## Question

Control plane apa yang paling tepat untuk memindahkan rate limiting dari in-memory per process ke enforcement yang konsisten lintas instance?

## Current baseline

- `apps/web` sudah punya rate limiting in-memory untuk auth dan public write
- `merchant-ops-svc` juga punya rate limiting in-memory untuk public onboarding
- stack repo saat ini sudah memiliki `postgres`, `rabbitmq`, `keycloak`, dan `temporal`
- stack repo saat ini belum memiliki API gateway/WAF/ingress policy layer yang sudah jadi bagian delivery path repo
- stack repo saat ini juga belum memiliki Redis

## Evaluation criteria

Kriteria yang dipakai:

1. Kesesuaian dengan arsitektur repo saat ini
2. Konsistensi lintas replica/runtime
3. Operability dan observability
4. Kemudahan rollout bertahap
5. Auditability untuk kebutuhan ISO 27001/27701

## Option 1: Redis-backed rate limiting di application layer

Deskripsi:

- `web` dan `merchant-ops-svc` tetap melakukan enforcement sendiri
- counter/window dipindah ke Redis/shared KV
- policy tetap dekat dengan route dan boundary bisnis

Kelebihan:

- cocok dengan desain repo saat ini yang memang sudah punya enforcement di app/service
- rollout bertahap paling mudah karena tidak mensyaratkan edge/gateway baru
- behavior per endpoint tetap eksplisit dan dekat dengan code path bisnis
- mudah dipakai sebagai shared primitive juga untuk session store bila `B1` memilih Redis

Kekurangan:

- menambah dependency runtime baru
- policy tetap tersebar di app/service bila tidak ada abstraction yang rapi
- abuse traffic tetap masuk ke app lebih dulu sebelum ditolak

Assessment:

- Fit untuk repo saat ini: tinggi
- Rollout complexity: sedang
- Strategic flexibility: tinggi

## Option 2: Gateway / ingress-native rate limiting

Deskripsi:

- enforcement utama diletakkan di gateway, ingress, WAF, atau API management layer
- app/service hanya mempertahankan fallback minimal

Kelebihan:

- traffic buruk bisa diblok sebelum masuk ke runtime aplikasi
- policy bisa dikonsolidasikan di satu tempat
- cocok untuk organisasi yang sudah punya platform edge matang

Kekurangan:

- repo ini belum menunjukkan gateway layer sebagai boundary delivery yang nyata
- policy business-specific seperti beda threshold per flow bisa jadi lebih sulit berubah cepat dari sisi aplikasi
- evidence dan debugging akan bergeser ke platform di luar repo

Assessment:

- Fit untuk repo saat ini: rendah sampai sedang
- Rollout complexity: tinggi
- Strategic flexibility: sedang

## Option 3: Hybrid edge + app fallback

Deskripsi:

- edge/gateway melakukan coarse-grained throttling
- app/service melakukan fine-grained throttling per use case

Kelebihan:

- defense in depth paling baik
- coarse abuse bisa disaring di edge, fine policy tetap dekat ke domain
- cocok sebagai end-state mature

Kekurangan:

- implementasi paling kompleks
- butuh dua policy plane yang harus sinkron
- terlalu berat sebagai langkah pertama untuk repo ini

Assessment:

- Fit untuk repo saat ini: sedang sebagai target akhir, rendah untuk langkah pertama
- Rollout complexity: sangat tinggi
- Strategic flexibility: sangat tinggi

## Recommendation

Rekomendasi awal: pilih **Option 1, Redis-backed rate limiting di application layer** sebagai keputusan implementasi pertama.

Alasannya:

- ini paling konsisten dengan struktur repo sekarang
- bisa menggantikan in-memory limit tanpa menunggu platform edge baru
- lebih mudah diverifikasi dari code, CI, dan delivery evidence repo
- membuka reuse Redis bila `B1` juga memilih Redis untuk session store

## Not-now decision

- **Option 2** sebaiknya tidak dijadikan langkah pertama kecuali organisasi memang sudah punya gateway/ingress control plane yang mature dan owned.
- **Option 3** lebih tepat diposisikan sebagai target tahap kedua setelah Option 1 stabil.

## Recommended next step

1. Jadikan Redis-backed limiter sebagai candidate keputusan untuk ADR-0004.
2. Definisikan policy matrix minimum:
   - auth start
   - auth callback
   - merchant application submit
   - merchant category suggestion submit
3. Tambahkan log/metric untuk limit hit per route.
