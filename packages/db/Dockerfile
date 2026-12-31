FROM node:20-alpine
# Prisma needs openssl to pick its engine
RUN apk add --no-cache openssl && npm install -g pnpm@9.15.9

WORKDIR /app
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml tsconfig.base.json ./
COPY packages/db ./packages/db
RUN pnpm install --frozen-lockfile --filter @field-ops/db
RUN pnpm --filter @field-ops/db build

CMD ["pnpm", "--filter", "@field-ops/db", "migrate:deploy"]
