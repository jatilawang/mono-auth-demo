# ADR-0008: Keep Order Management Embedded Until Third Runtime Or Independent SLA

- Status: Implemented
- Date: 2026-04-20
- Owners: Checkout & Orders, Platform Engineering

## Context

`packages/order-management` sekarang sudah lebih matang daripada capability embedded biasa:

- persistence sudah dipindah ke Postgres
- migration sudah versioned
- consumer aktif sudah ada dua runtime: `apps/web` dan `checkout-worker`
- flow checkout mulai melewati workflow orchestration terpisah

Ini membuat pertanyaan ekstraksi menjadi relevan: apakah `order-management` perlu segera dipromosikan menjadi service mandiri begitu consumer bertambah.

## Decision

Keputusan saat ini adalah **tetap mempertahankan `order-management` sebagai embedded/shared capability**, bukan service mandiri.

Promosi ke `order-management-svc` baru dilakukan bila minimal satu dari trigger berikut benar-benar muncul:

1. ada **runtime consumer ketiga** yang membutuhkan contract order lifecycle secara aktif
2. order lifecycle membutuhkan **release cadence** yang tidak lagi bisa bergerak atomik dengan `web` dan `checkout-worker`
3. checkout/order membutuhkan **SLA, scale profile, atau operational isolation** yang terpisah
4. boundary order mulai membutuhkan **inbound API/service contract** yang dimiliki consumer lain di luar monorepo slice saat ini

## Rationale

Menahan ekstraksi sekarang lebih masuk akal karena:

- dua consumer saat ini masih dimiliki repo dan tim yang sama
- perubahan schema, orchestration, dan API checkout masih lebih murah bila bisa dikirim atomik
- service split sekarang akan menambah surface area deploy, auth, observability, dan contract versioning tanpa kebutuhan operasional yang sebanding

## Consequences

Konsekuensi positif:

- evolusi schema/order flow tetap cepat
- perubahan checkout dan persistence order masih bisa diverifikasi dalam satu release gate compose
- biaya operasi tetap lebih rendah sampai ada tekanan boundary yang nyata

Tradeoff yang diterima:

- coupling antar-consumer tetap ada sampai trigger ekstraksi benar-benar muncul
- evaluasi boundary harus diulang setiap kali consumer atau SLA bertambah

## Review Trigger

ADR ini harus direview ulang bila:

- ada runtime consumer ketiga untuk `order-management`
- `web` dan `checkout-worker` mulai membutuhkan cadence deploy terpisah
- muncul kebutuhan contract order yang dikonsumsi boundary/service lain
