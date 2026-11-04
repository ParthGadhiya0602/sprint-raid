# Sprint Raid

Gamified backlog grooming and sprint retros. A CG Labs project.

## Repository layout (pnpm workspace)

```
apps/
  web/        Next.js frontend (host big-screen + player laptop views)
  server/     Express 5 API + Socket.IO realtime rooms + Postgres
packages/
  game/       Shared game rules and types (scales, room state machine, Risk Hunter, public view)
```

## Requirements

- Node 24 (`nvm use`)
- pnpm 9 (`corepack enable`)
- Docker (Postgres, and the full stack)

## Commands

| Command | What it does |
|---|---|
| `pnpm install` | Install all workspaces |
| `docker compose up -d db` | Start Postgres only (port 5433) |
| `pnpm dev` | Run web (http://localhost:3100) and server (http://localhost:4100) |
| `pnpm test` / `pnpm typecheck` / `pnpm lint` | Run across all workspaces |
| `docker compose up -d --build` | Full stack in containers (web 3100, server 4100, db 5433) |

Copy `.env.example` to `.env` for local values.
