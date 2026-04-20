# Decision Memo B1: Session Store Target Options

- Date: 2026-04-19
- Backlog item: [Implementation Backlog - Workstream B1](../implementation-backlog.md#workstream-b1-putuskan-target-store-untuk-auth-session)
- Related ADRs:
  - [ADR-0003](../adr/0003-trust-boundary-hardening-for-public-writes-and-review-auditability.md)
  - [ADR-0005](../adr/0005-replace-file-based-session-and-prototype-store-persistence.md)

## Question

Store apa yang paling tepat untuk menggantikan file-based session store pada `packages/identity-auth`?

## Current baseline

- browser hanya menyimpan opaque session ID
- payload session penuh tetap server-side
- session saat ini cocok untuk single-instance, tetapi masih file-based
- ada kebutuhan TTL, logout/delete, dan retention semantics yang jelas
- repo saat ini sudah punya Postgres, tetapi belum punya Redis

## Evaluation criteria

Kriteria yang dipakai:

1. Kesesuaian dengan karakter workload session
2. TTL, revoke, dan cleanup semantics
3. Latency dan operability
4. Kecocokan untuk scale-out runtime
5. Auditability tanpa menjadikan session store sebagai sistem record yang salah

## Option 1: Redis session store

Deskripsi:

- session payload dipindah ke Redis dengan TTL native
- logout/revoke dilakukan dengan delete key
- cleanup expired session didelegasikan ke engine store

Kelebihan:

- paling cocok untuk workload session yang ephemeral
- TTL native sederhana dan jelas
- latency rendah untuk BFF auth path
- cocok untuk multi-instance runtime
- paling selaras bila A1 juga memilih Redis-backed control plane

Kekurangan:

- menambah dependency runtime baru
- audit/reporting jangka panjang tetap harus memakai sistem lain
- perlu perhatian pada persistence mode Redis per environment

Assessment:

- Fit untuk workload session: tinggi
- Operational simplicity for sessions: tinggi
- Evidence suitability: baik bila dipasangkan dengan audit trail terpisah

## Option 2: Postgres session store

Deskripsi:

- session dipindah ke tabel Postgres
- expiry, cleanup, dan revocation diatur lewat kolom TTL/expired_at + job cleanup

Kelebihan:

- memakai platform yang sudah ada
- relatif mudah untuk query investigasi internal
- backup/restore sudah dekat dengan stack data yang ada

Kekurangan:

- bukan storage paling natural untuk session ephemeral
- cleanup/TTL harus dibangun sendiri
- berisiko membuat session store diperlakukan seperti system of record
- latency dan lock profile tidak seefisien Redis untuk auth path

Assessment:

- Fit untuk workload session: sedang
- Operational simplicity for sessions: sedang sampai rendah
- Evidence suitability: baik, tetapi dengan cost implementasi lebih tinggi

## Recommendation

Rekomendasi awal: pilih **Option 1, Redis session store** sebagai arah implementasi utama.

Alasannya:

- session adalah data ephemeral, bukan domain record utama
- TTL native lebih cocok daripada cleanup manual di Postgres
- logout/revoke semantics lebih sederhana
- paling natural untuk scale-out runtime `web`
- bisa berbagi dependency platform yang sama bila A1 juga memilih Redis

## Guardrail

Jika Redis dipilih, tetap pegang batasan ini:

- Redis dipakai untuk session state, bukan untuk audit trail jangka panjang
- auditability tetap datang dari log/audit event terpisah
- retention/deletion policy harus mendeskripsikan TTL, revoke, backup stance, dan failure mode Redis

## Not-now decision

- **Postgres** masih valid sebagai fallback bila organisasi menolak dependency Redis baru atau sudah punya operasi Postgres yang jauh lebih matang daripada Redis.
- Namun Postgres sebaiknya dianggap opsi kedua, bukan pilihan default, untuk workload session ini.

## Recommended next step

1. Jadikan Redis session store sebagai candidate keputusan untuk ADR-0005.
2. Definisikan session schema minimum:
   - key/session ID
   - payload terenkripsi atau payload minimal
   - TTL dan revoke semantics
3. Tentukan bagaimana logout global, expiry, dan incident response bekerja pada store baru.
