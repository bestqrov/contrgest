# Shared by every backend service. Build from the repository root:
#   docker build -f services/Dockerfile --build-arg SERVICE=api .
FROM node:20-alpine AS base
# Prisma needs openssl to pick its engine
RUN apk add --no-cache openssl && npm install -g pnpm@9.15.9
WORKDIR /app

FROM base AS builder
ARG SERVICE
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml tsconfig.base.json ./
COPY packages/db ./packages/db
COPY packages/shared ./packages/shared
COPY services/${SERVICE} ./services/${SERVICE}
RUN pnpm install --frozen-lockfile --filter "@field-ops/${SERVICE}..."
RUN pnpm --filter "@field-ops/${SERVICE}..." build

FROM base AS runner
ARG SERVICE
ENV NODE_ENV=production
# pnpm links every package to /app/node_modules, so the folders are kept together
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/services/${SERVICE} ./services/${SERVICE}
WORKDIR /app/services/${SERVICE}
USER node
CMD ["node", "dist/server.js"]
