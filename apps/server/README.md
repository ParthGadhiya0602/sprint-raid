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
| POST | `/api/teams/:teamId/sessions` | facilitator |
| GET | `/api/sessions/:code` | public |
