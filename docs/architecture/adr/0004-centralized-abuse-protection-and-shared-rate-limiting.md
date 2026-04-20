# ADR-0004: Centralized Abuse Protection and Shared Rate Limiting

- Status: Proposed
- Date: 2026-04-19
- Owners: Platform Engineering, Identity & Access, Merchant Operations, Trust & Compliance

## Context

ADR-0003 sudah menambahkan baseline rate limiting dan request hardening. Namun implementasinya masih in-memory dan hidup per process.

Kondisi ini cukup untuk local stack dan single-instance runtime, tetapi belum cukup bila:

- `web` atau `merchant-ops-svc` berjalan dengan lebih dari satu replica
- rate limit perlu konsisten lintas restart/runtime
- team ingin membedakan antara anti-bot, abuse throttling, dan quota operasional
- compliance evidence membutuhkan review threshold, exception handling, dan observability yang lebih terpusat

## Decision

Kami mengusulkan bahwa kontrol anti-abuse utama harus dipromosikan dari in-process helper menjadi shared control yang dikelola platform.

Target keputusan implementasinya:

1. Rate limiting auth dan public onboarding dipindah ke backing store/shared enforcement yang konsisten lintas instance.
2. Enforcement dibagi per use case minimal:
   - auth flow start/callback
   - merchant application submit
   - merchant category suggestion submit
3. Threshold, window, dan exception harus configurable tanpa code change per environment.
4. Event rate-limit hit harus observable dan bisa diekspor ke log/metrics terpusat.
5. Bila edge control tersedia, edge harus menjadi line of defense pertama; app/service tetap mempertahankan fallback minimal untuk defense in depth.

## Consequences

Konsekuensi positif yang diharapkan:

- throttle menjadi konsisten lintas replica
- abuse detection lebih cocok untuk production-like deployment
- threshold dan exception bisa diaudit dengan lebih baik

Tradeoff yang diterima:

- ada ketergantungan baru ke platform capability seperti Redis, gateway, WAF, atau ingress policy
- incident diagnosis menjadi lintas boundary app dan platform
- rollout perlu hati-hati agar tidak memblokir traffic valid

## Candidate Options

Opsi yang layak dievaluasi:

1. Redis-backed rate limiting dari application layer.
2. API gateway / ingress-native rate limiting.
3. Kombinasi edge enforcement + app fallback.

## Follow-up

| Item | Status | Notes |
| --- | --- | --- |
| Pilih control plane utama untuk rate limiting | Open | Redis-backed atau gateway-native. |
| Definisikan policy matrix per endpoint dan per actor class | Open | Guest, authenticated buyer, internal reviewer, internal service. |
| Tambahkan metrics dan alert untuk rate-limit hit dan false positive | Open | Minimal threshold breach per route. |
| Dokumentasikan exception process dan owner approval | Open | Dibutuhkan untuk trail governance. |

Backlog operasional untuk ADR ini:

- [Implementation Backlog - Track A](../implementation-backlog.md#track-a-adr-0004-centralized-abuse-protection-and-shared-rate-limiting)
- [Decision Memo A1](../decision-memos/a1-shared-rate-limiting-control-plane-options.md)

## Review Trigger

ADR ini harus direview ulang bila:

- shared edge/platform control sudah tersedia
- service `merchant-ops-svc` atau `web` mulai horizontal scale
- ada incident abuse yang menunjukkan in-memory control tidak cukup
