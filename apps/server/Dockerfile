# Build context: repo root (see docker-compose.yml).
FROM node:24-alpine
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/server/package.json apps/server/
COPY packages/game/package.json packages/game/
RUN pnpm install --frozen-lockfile --filter @sprint-raid/server...
COPY apps/server apps/server
COPY packages/game packages/game
ENV NODE_ENV=production
EXPOSE 4100
CMD ["pnpm", "--filter", "@sprint-raid/server", "start"]
