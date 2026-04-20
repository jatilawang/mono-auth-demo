# Implementation Backlog

Dokumen ini menurunkan keputusan arsitektur yang masih `Proposed` menjadi backlog implementasi yang lebih operasional.

## Active Tracks

### Track A: ADR-0004 Centralized Abuse Protection and Shared Rate Limiting

Referensi keputusan:

- [ADR-0004 - Centralized Abuse Protection and Shared Rate Limiting](./adr/0004-centralized-abuse-protection-and-shared-rate-limiting.md)
- [ADR-0003 - Trust Boundary Hardening for Public Writes and Review Auditability](./adr/0003-trust-boundary-hardening-for-public-writes-and-review-auditability.md)

Target hasil:

- rate limiting tidak lagi hanya in-memory per process
- threshold dan exception bisa dikelola per environment
- hit rate limit bisa diamati dan diaudit lintas boundary

#### Workstream A1: Pilih control plane

- Owner utama: Platform Engineering
- Consulted: Identity & Access, Merchant Operations, Trust & Compliance
- Status: Open
- Decision memo: [A1 - Shared Rate Limiting Control Plane Options](./decision-memos/a1-shared-rate-limiting-control-plane-options.md)
- Deliverables:
  - keputusan apakah enforcement utama ada di Redis-backed app layer, gateway/ingress, atau kombinasi edge + app fallback
  - decision note yang menjelaskan tradeoff latency, operability, dan auditability
  - mapping environment dev, staging, prod
- Definition of done:
  - option dipilih dengan owner yang jelas
  - dependency platform yang dibutuhkan sudah dicatat
  - rollout path per environment sudah disepakati

#### Workstream A2: Policy matrix dan threshold

- Owner utama: Identity & Access
- Consulted: Merchant Operations, Customer Experience, Trust & Compliance
- Status: Open
- Deliverables:
  - matrix rate limit per endpoint/actor
  - threshold auth flow start/callback
  - threshold onboarding merchant application
  - threshold onboarding merchant category suggestion
  - aturan override/allowlist yang boleh dipakai
- Definition of done:
  - setiap public write path punya threshold eksplisit
  - exception path punya owner approval
  - matrix terhubung ke risk register dan delivery evidence

#### Workstream A3: Observability dan evidence

- Owner utama: Platform Engineering
- Consulted: Trust & Compliance, Merchant Operations
- Status: Open
- Deliverables:
  - log/metric event untuk rate-limit hit
  - alert threshold untuk spike abuse atau false positive
  - dashboard/query minimal untuk investigasi
- Definition of done:
  - hit rate limit dapat dicari berdasarkan route dan request class
  - evidence review cadence dicatat
  - runbook incident abuse diperbarui bila perlu

#### Workstream A4: Rollout dan fallback

- Owner utama: Platform Engineering
- Consulted: Customer Experience, Merchant Operations
- Status: Open
- Deliverables:
  - rollout bertahap untuk `web` dan `merchant-ops-svc`
  - fallback behavior bila shared control plane gagal
  - smoke verification untuk policy utama
- Definition of done:
  - shared control aktif pada path target
  - fallback defense in depth tetap ada
  - verification masuk ke CI atau runbook release

### Track B: ADR-0005 Replace File-Based Session and Prototype Store Persistence

Referensi keputusan:

- [ADR-0005 - Replace File-Based Session and Prototype Store Persistence](./adr/0005-replace-file-based-session-and-prototype-store-persistence.md)
- [ADR-0003 - Trust Boundary Hardening for Public Writes and Review Auditability](./adr/0003-trust-boundary-hardening-for-public-writes-and-review-auditability.md)

Target hasil:

- session store tidak lagi bergantung pada filesystem host
- prototype storefront tidak lagi bertahan sebagai silent production dependency
- retention, deletion, backup, dan restore path lebih layak audit

#### Workstream B1: Putuskan target store untuk auth session

- Owner utama: Identity & Access
- Consulted: Platform Engineering, Trust & Compliance
- Status: Completed
- Decision memo: [B1 - Session Store Target Options](./decision-memos/b1-session-store-target-options.md)
- Deliverables:
  - pilihan target store: Postgres
  - evaluasi TTL, revoke/logout semantics, auditability, dan operational cost
  - migration strategy untuk active session
- Definition of done:
  - target store dipilih
  - session lifecycle dan retention semantics terdokumentasi
  - migration/rollback plan tersedia
  - runtime `web` production-like tidak lagi memakai filesystem host untuk session

#### Workstream B2: Putuskan nasib storefront owner prototype

- Owner utama: Customer Experience
- Consulted: Platform Engineering, Trust & Compliance
- Status: Completed
- Deliverables:
  - keputusan flow seller-local tetap dipertahankan sebagai capability channel `web` untuk sekarang
  - metadata storefront dipindah ke Postgres dan aset binernya ke MinIO
  - trigger review ulang service extraction didokumentasikan
- Definition of done:
  - tidak ada lagi dependency file store pada metadata storefront
  - storage direction dan ownership saat ini sudah tegas

#### Workstream B3: Backup, retention, dan deletion evidence

- Owner utama: Trust & Compliance
- Consulted: Identity & Access, Customer Experience, Platform Engineering
- Status: Open
- Deliverables:
  - update retention/deletion standard untuk storage baru
  - backup/restore evidence requirements
  - DSR and incident search implications
- Definition of done:
  - privacy evidence dan delivery evidence diperbarui
  - restore path dan deletion path bisa ditunjukkan
  - owner review tercatat

#### Workstream B4: Implementation sequencing

- Owner utama: Platform Engineering
- Consulted: Identity & Access, Customer Experience
- Status: Completed
- Deliverables:
  - urutan delivery auth session store dan storefront metadata sudah dieksekusi
  - release plan dan blast-radius mitigation sudah tercermin di release gate production-like
  - cleanup plan untuk filesystem artifact lama sudah dijalankan di kode, env, dan compose
- Definition of done:
  - pekerjaan dibagi ke increment yang kecil
  - rollback plan ada
  - cleanup path untuk file store lama jelas
  - `AUTH_SESSION_DIR` dan `STOREFRONT_DATA_FILE` tidak lagi menjadi dependency runtime

### Track C: ADR-0007 Standardize Production-Like Local Verification and Release Gate

Referensi keputusan:

- [ADR-0007 - Standardize Production-Like Local Verification and Release Gate](./adr/0007-standardize-production-like-local-verification-and-release-gate.md)
- [ADR-0006 - Web Channel Runtime Is Vite SPA Plus Node BFF](./adr/0006-web-channel-runtime-is-vite-spa-plus-node-bff.md)

Target hasil:

- production-like stack lokal menjadi release gate yang repeatable, bukan tribal knowledge
- override environment yang wajib untuk verifikasi lokal tidak lagi tersebar di chat atau shell history
- smoke test dan e2e mengikuti kontrak runtime yang benar untuk SPA + BFF

#### Workstream C1: Satukan profile environment local-production

- Owner utama: Platform Engineering
- Consulted: Identity & Access, Merchant Operations, Checkout & Orders
- Status: In Progress
- Deliverables:
  - satu profile env atau helper command resmi untuk stack production-like lokal
  - mapping nilai yang boleh tetap placeholder vs yang wajib override
  - dokumentasi prioritas override `.env` terhadap `.env.example`
- Definition of done:
  - tim punya satu entrypoint yang repeatable untuk bring-up stack production-like
  - tidak ada lagi ambiguity soal secret local-production, token internal, dan session dir

#### Workstream C2: Konsolidasikan verification gate

- Owner utama: Platform Engineering
- Consulted: Customer Experience, Identity & Access, Merchant Operations, Checkout & Orders
- Status: In Progress
- Deliverables:
  - satu flow verifikasi resmi yang menjalankan smoke HTTP, auth e2e, storefront asset upload e2e, merchant-ops smoke, dan checkout-worker runtime verification
  - urutan verifikasi yang mendahulukan failure paling murah/cepat
  - output yang cukup jelas untuk membedakan config issue, packaging issue, dan contract regression
- Definition of done:
  - release gate bisa dijalankan tanpa menyusun ulang command manual dari dokumentasi atau chat
  - failure mode utama sudah punya label yang jelas

#### Workstream C3: Ratakan kontrak test runtime

- Owner utama: Customer Experience
- Consulted: Identity & Access, Merchant Operations
- Status: Open
- Deliverables:
  - audit script e2e yang masih mengasumsikan SSR atau filesystem host yang salah
  - penyesuaian assertion agar mengikuti kontrak SPA+BFF dan boundary service yang aktual
  - rule dokumentasi untuk test baru agar tidak mengulang asumsi runtime lama
- Definition of done:
  - auth, dashboard, dan authz test tidak lagi bergantung pada asumsi Next.js atau HTML server-rendered
  - script yang butuh filesystem container atau env stack dijalankan dari konteks yang benar

### Track D: ADR-0009 Prepare Offline Verification Artifacts And Internal Mirrors

Referensi keputusan:

- [ADR-0009 - Prepare Offline Verification Artifacts And Internal Mirrors](./adr/0009-prepare-offline-verification-artifacts-and-internal-mirrors.md)

Target hasil:

- repo punya baseline artefak offline yang repeatable untuk local-production
- image bundle, internal registry/cache, dan dependency mirror tidak lagi menjadi tribal knowledge
- verification semi-offline bisa dijalankan dengan kontrol freshness yang jelas

#### Workstream D1: Validasi restore pada host bersih

- Owner utama: Platform Engineering
- Consulted: Identity & Access, Checkout & Orders
- Status: Open
- Deliverables:
  - uji load image archive pada host/runner bersih
  - uji restore PNPM store archive pada host/runner bersih
  - catatan gap bila ada dependency yang masih diam-diam butuh upstream
- Definition of done:
  - ada bukti bahwa bundle offline bisa dipakai pada host baru
  - failure mode yang masih bergantung upstream terdokumentasi

#### Workstream D2: Freshness dan ownership artefak

- Owner utama: Platform Engineering
- Consulted: Trust & Compliance
- Status: Open
- Deliverables:
  - cadence refresh bundle offline
  - owner yang bertanggung jawab atas update image/dependency bundle
  - aturan cleanup/retention bundle lama
- Definition of done:
  - freshness policy tertulis
  - ownership update bundle jelas

### Track E: ADR-0010 Clarify Storefront Seller Capability Lifecycle Before Service Extraction

Referensi keputusan:

- [ADR-0010 - Clarify Storefront Seller Capability Lifecycle Before Service Extraction](./adr/0010-clarify-storefront-seller-capability-lifecycle-before-service-extraction.md)

Target hasil:

- capability seller/storefront tidak tumbuh diam-diam tanpa trigger extraction
- tindak lanjut setelah storage migration bergeser ke lifecycle, backup/restore, dan ownership
- boundary `web` tetap sehat sampai memang ada alasan kuat untuk mempromosikan service baru

#### Workstream E1: Retention, backup, dan restore baseline

- Owner utama: Trust & Compliance
- Consulted: Customer Experience, Platform Engineering
- Status: Open
- Deliverables:
  - baseline retention untuk database `storefront` dan object store MinIO
  - restore path minimal untuk metadata + aset
  - evidence yang dibutuhkan untuk local-production dan audit internal
- Definition of done:
  - lifecycle data seller/storefront terdokumentasi
  - restore path minimum bisa ditunjukkan

#### Workstream E2: Extraction trigger seller/storefront

- Owner utama: Customer Experience
- Consulted: Platform Engineering
- Status: Open
- Deliverables:
  - trigger resmi promosi ke service/domain mandiri
  - indikator consumer kedua, SLA/cadence, atau workflow complexity yang dianggap cukup
  - keputusan apakah seller flow tetap channel-owned dalam horizon dekat
- Definition of done:
  - tim punya trigger extraction yang eksplisit
  - scope seller tidak lagi bertambah tanpa review boundary

## Recommended Sequencing

1. Selesaikan `A1` dan `B1` terlebih dahulu karena keduanya membuka keputusan platform utama.
2. Jalankan `A2` paralel dengan `B2` karena keduanya butuh clarity bisnis/policy.
3. Selesaikan `A3` dan `B3` sebelum rollout final agar evidence trail tidak tertinggal dari implementasi.
4. Jalankan `C1` sebelum menambah lagi script verifikasi baru agar profile environment tidak makin menyebar.
5. Lakukan `A4` dan `B4` sebagai execution gate terakhir.
6. Jalankan `D1` sebelum mengklaim jalur offline sebagai verification fallback yang matang.
7. Jalankan `E1` dan `E2` sebelum seller/storefront naik status dari channel capability menjadi domain yang lebih operasional.

## Review Rule

- Review backlog ini setiap kali ada ADR baru yang menyentuh security, privacy, storage, atau platform control.
- Tutup item backlog hanya bila definition of done terpenuhi dan evidence link sudah ditambahkan ke dokumen compliance terkait.
