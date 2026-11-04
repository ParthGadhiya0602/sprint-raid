# Build context: repo root (see docker-compose.yml).
FROM node:24-alpine
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/web/package.json apps/web/
COPY packages/game/package.json packages/game/
RUN pnpm install --frozen-lockfile --filter @sprint-raid/web...
COPY apps/web apps/web
COPY packages/game packages/game
# Rewrites and NEXT_PUBLIC_* values are baked in at build time.
ARG API_URL=http://server:4100
ARG NEXT_PUBLIC_SOCKET_URL=http://localhost:4100
ENV API_URL=$API_URL NEXT_PUBLIC_SOCKET_URL=$NEXT_PUBLIC_SOCKET_URL
RUN pnpm --filter @sprint-raid/web build
ENV NODE_ENV=production
EXPOSE 3000
CMD ["pnpm", "--filter", "@sprint-raid/web", "start"]
