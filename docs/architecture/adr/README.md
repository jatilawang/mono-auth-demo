# Architecture Decision Records

Direktori ini menyimpan keputusan arsitektur yang perlu bisa direview ulang, diaudit, dan ditindaklanjuti lintas team.

Backlog implementasi yang menurunkan ADR `Proposed` ada di [implementation-backlog.md](../implementation-backlog.md).

Format minimum setiap ADR:

- `Status`: proposed, accepted, implemented, superseded, atau rejected
- `Date`: tanggal keputusan dicatat
- `Context`: masalah atau tekanan arsitektur yang memicu keputusan
- `Decision`: keputusan yang diambil
- `Consequences`: dampak yang sengaja diterima
- `Follow-up`: pekerjaan lanjutan yang masih terbuka

Index ADR saat ini:

- [ADR-0001 - Merchant Ops Reviewer Authorization Boundary](./0001-merchant-ops-reviewer-authorization-boundary.md) (`Implemented`)
- [ADR-0002 - Checkout Worker Runtime Packaging](./0002-checkout-worker-runtime-packaging.md) (`Implemented`)
- [ADR-0003 - Trust Boundary Hardening for Public Writes and Review Auditability](./0003-trust-boundary-hardening-for-public-writes-and-review-auditability.md) (`Implemented`)
- [ADR-0004 - Centralized Abuse Protection and Shared Rate Limiting](./0004-centralized-abuse-protection-and-shared-rate-limiting.md) (`Proposed`)
- [ADR-0005 - Replace File-Based Session and Prototype Store Persistence](./0005-replace-file-based-session-and-prototype-store-persistence.md) (`Implemented`)
- [ADR-0006 - Web Channel Runtime Is Vite SPA Plus Node BFF](./0006-web-channel-runtime-is-vite-spa-plus-node-bff.md) (`Implemented`)
- [ADR-0007 - Standardize Production-Like Local Verification and Release Gate](./0007-standardize-production-like-local-verification-and-release-gate.md) (`Implemented`)
- [ADR-0008 - Keep Order Management Embedded Until Third Runtime Or Independent SLA](./0008-keep-order-management-embedded-until-third-runtime-or-independent-sla.md) (`Implemented`)
- [ADR-0009 - Prepare Offline Verification Artifacts And Internal Mirrors](./0009-prepare-offline-verification-artifacts-and-internal-mirrors.md) (`Implemented`)
- [ADR-0010 - Clarify Storefront Seller Capability Lifecycle Before Service Extraction](./0010-clarify-storefront-seller-capability-lifecycle-before-service-extraction.md) (`Proposed`)
