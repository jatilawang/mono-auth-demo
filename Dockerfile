FROM node:22-alpine AS base

ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
ENV NEXT_TELEMETRY_DISABLED=1

RUN apk add --no-cache libc6-compat
RUN corepack enable

WORKDIR /app

FROM base AS deps

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY apps/web/package.json apps/web/package.json
COPY apps/docs/package.json apps/docs/package.json
COPY packages/identity-auth/package.json packages/identity-auth/package.json
COPY packages/order-management/package.json packages/order-management/package.json
COPY packages/checkout-orchestration/package.json packages/checkout-orchestration/package.json
COPY packages/ui/package.json packages/ui/package.json
COPY packages/merchant-ops/package.json packages/merchant-ops/package.json
COPY packages/merchant-ops-contract/package.json packages/merchant-ops-contract/package.json
COPY packages/eslint-config/package.json packages/eslint-config/package.json
COPY packages/typescript-config/package.json packages/typescript-config/package.json
COPY services/merchant-ops-svc/package.json services/merchant-ops-svc/package.json

RUN pnpm install --frozen-lockfile

FROM deps AS web-builder

COPY . .

RUN pnpm --filter web build

FROM deps AS docs-builder

COPY . .

RUN pnpm --filter docs build

FROM base AS merchant-ops-svc-builder

COPY . .

RUN pnpm install --frozen-lockfile
RUN pnpm --filter merchant-ops-svc build

FROM node:22-bookworm-slim AS worker-base

ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
ENV NEXT_TELEMETRY_DISABLED=1

RUN corepack enable

WORKDIR /app

FROM worker-base AS worker-deps

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY apps/web/package.json apps/web/package.json
COPY apps/docs/package.json apps/docs/package.json
COPY packages/identity-auth/package.json packages/identity-auth/package.json
COPY packages/order-management/package.json packages/order-management/package.json
COPY packages/checkout-orchestration/package.json packages/checkout-orchestration/package.json
COPY packages/ui/package.json packages/ui/package.json
COPY packages/merchant-ops/package.json packages/merchant-ops/package.json
COPY packages/merchant-ops-contract/package.json packages/merchant-ops-contract/package.json
COPY packages/eslint-config/package.json packages/eslint-config/package.json
COPY packages/typescript-config/package.json packages/typescript-config/package.json
COPY services/merchant-ops-svc/package.json services/merchant-ops-svc/package.json

RUN pnpm install --frozen-lockfile

FROM base AS web-runner

ENV NODE_ENV=production

COPY --from=deps --chown=node:node /app/package.json ./package.json
COPY --from=deps --chown=node:node /app/pnpm-lock.yaml ./pnpm-lock.yaml
COPY --from=deps --chown=node:node /app/pnpm-workspace.yaml ./pnpm-workspace.yaml
COPY --from=deps --chown=node:node /app/turbo.json ./turbo.json
COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --from=web-builder --chown=node:node /app/apps/web ./apps/web
COPY --from=web-builder --chown=node:node /app/packages ./packages
COPY --from=deps --chown=node:node /app/packages/order-management/node_modules ./packages/order-management/node_modules
COPY --chown=node:node ./scripts ./scripts

USER node

EXPOSE 3000

CMD ["sh", "-c", "pnpm --filter @repo/order-management migrate && pnpm --filter web migrate && cd apps/web && PORT=3000 pnpm start"]

FROM base AS merchant-ops-svc-runner

ENV NODE_ENV=production

COPY --from=merchant-ops-svc-builder --chown=node:node /app/package.json ./package.json
COPY --from=merchant-ops-svc-builder --chown=node:node /app/pnpm-lock.yaml ./pnpm-lock.yaml
COPY --from=merchant-ops-svc-builder --chown=node:node /app/pnpm-workspace.yaml ./pnpm-workspace.yaml
COPY --from=merchant-ops-svc-builder --chown=node:node /app/turbo.json ./turbo.json
COPY --from=merchant-ops-svc-builder --chown=node:node /app/node_modules ./node_modules
COPY --from=merchant-ops-svc-builder --chown=node:node /app/services ./services
COPY --from=merchant-ops-svc-builder --chown=node:node /app/packages ./packages
COPY --from=merchant-ops-svc-builder --chown=node:node /app/scripts ./scripts

USER node

EXPOSE 4001

CMD ["sh", "-c", "pnpm --filter merchant-ops-svc migrate && node --experimental-strip-types services/merchant-ops-svc/src/index.ts"]

FROM base AS docs-runner

ENV NODE_ENV=production

COPY --from=deps --chown=node:node /app/package.json ./package.json
COPY --from=deps --chown=node:node /app/pnpm-lock.yaml ./pnpm-lock.yaml
COPY --from=deps --chown=node:node /app/pnpm-workspace.yaml ./pnpm-workspace.yaml
COPY --from=deps --chown=node:node /app/turbo.json ./turbo.json
COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --from=docs-builder --chown=node:node /app/apps/docs ./apps/docs
COPY --from=docs-builder --chown=node:node /app/packages ./packages

USER node

EXPOSE 3001

CMD ["sh", "-c", "cd apps/docs && pnpm exec next start --hostname 0.0.0.0 --port 3001"]

FROM worker-base AS checkout-worker-runner

ENV NODE_ENV=production

COPY --from=worker-deps --chown=node:node /app/package.json ./package.json
COPY --from=worker-deps --chown=node:node /app/pnpm-lock.yaml ./pnpm-lock.yaml
COPY --from=worker-deps --chown=node:node /app/pnpm-workspace.yaml ./pnpm-workspace.yaml
COPY --from=worker-deps --chown=node:node /app/turbo.json ./turbo.json
COPY --from=worker-deps --chown=node:node /app/node_modules ./node_modules
COPY --chown=node:node ./packages ./packages
COPY --from=worker-deps --chown=node:node /app/packages/order-management/node_modules ./packages/order-management/node_modules
COPY --from=worker-deps --chown=node:node /app/packages/checkout-orchestration/node_modules ./packages/checkout-orchestration/node_modules

USER node

CMD ["sh", "-c", "pnpm --filter @repo/order-management migrate && ./packages/checkout-orchestration/node_modules/.bin/tsx packages/checkout-orchestration/src/worker.ts"]
