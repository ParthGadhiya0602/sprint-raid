# @sprint-raid/server

Express 5 REST API and Socket.IO realtime rooms, backed by Postgres.

## Structure (class-based, constructor injection)

```
src/
  index.ts              bootstrap: load env, start server, graceful shutdown
  container.ts          composition root - the only place classes are wired together
  server.ts             SprintRaidServer: migrations, HTTP + Socket.IO lifecycle
  app.ts                App: Express app, /api routes, 404, error handler
  config/env.ts         loadEnv(): validated environment (zod)
  db/                   Database (pool), Migrator (numbered .sql files)
  shared/               HttpError classes, parseOrThrow (zod), id checks
  middleware/           ErrorMiddleware, TeamAccessMiddleware (load team, facilitator key)
  modules/<feature>/    one folder per feature:
    *.routes.ts         XRoutes class: builds an Express Router from the controller
    *.controller.ts     XController: HTTP in/out, try/catch -> next(err)
    *.service.ts        XService: business rules; no HTTP, no SQL
    *.repository.ts     XRepository: SQL only
    *.schemas.ts        request validation (zod)
  realtime/
    socket.gateway.ts   SocketGateway: Socket.IO server + room layer
    room.handlers.ts    RoomHandlers: socket events -> RoomService, errors back to sender
    room.service.ts     RoomService: load, apply event, persist (rollback on failure), timers, broadcast
    room-registry.ts    RoomRegistry: in-memory rooms, per-room queues, timers, member sockets
    room.types.ts       socket + facilitator action types
db/
  migrations/           numbered .sql files, applied once each on start
  init/                 Postgres container init (creates the test database)
```

Calls flow one way: routes -> controller -> service -> repository. Game rules live in
`@sprint-raid/game`; the server never decides game outcomes itself.

## Error handling

- Controllers and middleware: every async handler is `try { ... } catch (err) { next(err) }`.
- `ErrorMiddleware.handle` turns `HttpError`s into their status, body-parser 4xx errors into 4xx, everything else into a logged 500.
- Repositories catch only database errors they can translate (unique room code -> `DuplicateRoomCodeError`); services catch only what they can recover from (retry another code). Everything else propagates.
- Realtime: each socket handler catches; `RoomError` goes back to the sender, other errors are logged. If saving a result fails, the room state is rolled back.
- Startup failures (bad env, failed migration) log one clear line and exit 1; SIGINT/SIGTERM shut down cleanly.

## API

| Method | Path | Access |
|---|---|---|
| GET | `/api/health` | public |
| POST | `/api/teams` | public, returns the facilitator key once |
| GET | `/api/teams/:teamId` | public |
| GET / POST | `/api/teams/:teamId/roster` | public |
| GET | `/api/teams/:teamId/stories` | facilitator (`x-facilitator-key`) |
| POST | `/api/teams/:teamId/stories/import` | facilitator, `text/csv` body |
| POST | `/api/teams/:teamId/stories/import-jira` | facilitator, returns the story id per key |
| POST | `/api/teams/:teamId/stories/order` | facilitator, `storyIds` in their new order |
| GET | `/api/teams/:teamId/stories/export.csv` | facilitator |
| POST | `/api/teams/:teamId/sessions` | facilitator, optional `storyIds` |
| GET / POST | `/api/teams/:teamId/sprints` | facilitator |
| GET | `/api/teams/:teamId/sprints/:sprintId` | facilitator |
| POST | `/api/teams/:teamId/sprints/:sprintId/stories/:storyId/done` | facilitator, manual sprints |
| POST | `/api/teams/:teamId/sprints/:sprintId/jira-sync` | facilitator, Jira sprints |
| POST | `/api/teams/:teamId/sprints/:sprintId/retro` | facilitator, optional `storyIds` (done stories only) |
| GET | `/api/sessions/:code` | public |

## Demo data

`scripts/seed.ts` creates the team "Payments Squad": 6 roster members, 12 stories, a finished grooming
session (2 showdowns, a Risk Hunter result), "Sprint 42" (48 HP, 6 of 8 done) ready for its retro, and an
earlier retro so streaks and last retro's actions show. Re-running replaces only the seed team.

```bash
docker compose exec server pnpm --filter @sprint-raid/server seed
# or against the Compose database from your machine:
DATABASE_URL=postgres://sr:sr@localhost:5433/sprint_raid pnpm --filter @sprint-raid/server seed
```

It prints the facilitator link. Open it, then Sprints → Sprint 42 → Start retro. In the hindsight vote,
confirming 13 for PAY-140 gives Kabir a "told you so".
