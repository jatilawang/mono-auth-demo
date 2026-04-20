# Services Lane

`services/*` disediakan untuk microservice yang benar-benar punya alasan operasional.

Admission checklist minimum:

- ada owner team yang jelas
- ada contract/interface yang stabil
- ada build, lint, typecheck, dan deployment path
- ada observability dan runtime configuration boundary
- ada alasan kuat mengapa capability tidak lagi cukup sebagai package di monorepo

Jangan membuat placeholder service kosong.

`services/merchant-ops-svc` sekarang juga menulis domain event ke outbox Postgres dan mengirimkannya ke RabbitMQ secara asynchronous lewat native AMQP transport. Ini berarti boundary merchant ops sudah **event-ready di sisi publisher**, tetapi belum boleh dianggap event-driven architecture penuh sebelum ada consumer boundary yang nyata dan stabil:

- `merchant.application.submitted`
- `merchant.category-suggestion.submitted`
- `merchant.category-suggestion.reviewed`
