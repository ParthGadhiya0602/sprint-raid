# @sprint-raid/server

Express 5 REST API and Socket.IO realtime rooms, backed by Postgres.

## Structure

```
src/
  index.ts            bootstrap: migrate, then listen
  server.ts           HTTP server + Express app + Socket.IO
  app.ts              Express app: /api router, 404, error handler
  routes.ts           mounts every module router under /api
  config/env.ts       validated environment (zod)
  db/                 postgres client + SQL migrations runner
  shared/             HttpError types, zod parse helper, id checks
  middleware/         error handler, team loading + facilitator auth
  modules/<feature>/  one folder per feature, layered:
    *.routes.ts       URL -> controller (+ middleware)
    *.controller.ts   HTTP in/out: parse request, call service, send response
    *.service.ts      business rules; no HTTP, no SQL
    *.repository.ts   SQL only
    *.schemas.ts      request validation (zod)
  realtime/
    socket.ts         creates Socket.IO server and wires the room layer
    room.handlers.ts  socket events -> room service (auth + input checks)
    room.service.ts   room lifecycle: load, apply event, persist, timers, broadcast
    room-registry.ts  in-memory rooms, per-room queues, timers, member sockets
    room.types.ts     socket + facilitator action types
db/
  migrations/         numbered .sql files, applied once each on start
  init/               Postgres container init (creates the test database)
```

Rules flow one way: routes -> controller -> service -> repository. Game rules live in
`@sprint-raid/game`; the server never decides game outcomes itself.

## API

| Method | Path | Access |
|---|---|---|
| GET | `/api/health` | public |
| POST | `/api/teams` | public, returns the facilitator key once |
| GET | `/api/teams/:teamId` | public |
| GET / POST | `/api/teams/:teamId/roster` | public |
| GET | `/api/teams/:teamId/stories` | facilitator (`x-facilitator-key`) |
| POST | `/api/teams/:teamId/stories/import` | facilitator, `text/csv` body |
| POST | `/api/teams/:teamId/sessions` | facilitator |
| GET | `/api/sessions/:code` | public |
