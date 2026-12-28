# Sprint Raid

Sprint Raid turns backlog grooming and sprint retros into a live team game. The facilitator runs the
meeting on a shared big screen, and everyone else joins from their own laptop with a room code. No
player accounts are needed.

An optional browser extension starts meetings straight from a Jira board. It only reads from Jira and
never changes anything there.

## What it does

### Grooming

- The team votes on each story with Fibonacci or T-shirt cards. Votes stay hidden until the reveal.
- When votes are far apart, the highest and lowest voters get 30 seconds each to make their case in a
  **showdown**, and the team votes again. Each story allows up to two showdowns.
- The facilitator records the agreed points, or parks the story for later.
- One player is the secret **Risk Hunter**, who raises a hidden risk. At the end, everyone guesses who
  it was. Correct guesses and an uncaught hunter with a real risk earn points.

### Retro

A retro looks back at one sprint, step by step:

1. **Boss result:** the sprint is a boss whose HP is the committed points. Finished stories do damage.
2. **Hindsight vote:** the team votes on what each finished story was really worth.
3. **Oracle leaderboard:** players score for first grooming votes that were right or close.
4. **Shout-outs:** players thank each other.
5. **Cards and dot votes:** what went well, what did not and what to try, with optional anonymity.
6. **Actions:** agreed actions get an owner and return at the next retro.

### Stories and sprints

- Import stories from a CSV file or from Jira, and reorder them on the setup page.
- Create sprints from groomed stories, or from a Jira sprint.
- Export the agreed points as CSV.

## Run it locally

You need:

- Node 24 (`nvm use`)
- pnpm 9 (`corepack enable`)
- Docker, for Postgres

```bash
pnpm install
docker compose up -d db
DATABASE_URL=postgres://sr:sr@localhost:5433/sprint_raid pnpm dev
```

Open http://localhost:3100. The API runs on http://localhost:4100, and database migrations run when the
server starts. `pnpm dev` does not read `.env`, so set `DATABASE_URL` in the shell as shown.

To run everything in containers instead, with no Node or pnpm on your machine:

```bash
docker compose up -d --build
```

Both ways use ports 3100 and 4100, so run only one at a time.

### Try it with demo data

```bash
DATABASE_URL=postgres://sr:sr@localhost:5433/sprint_raid pnpm --filter @sprint-raid/server seed
```

This creates a demo team with a sprint ready for its retro, and prints the team's facilitator link.

## Run a meeting

1. Create a team on the home page. Keep the facilitator link private, because it controls the team's
   meetings.
2. Add everyone who will vote to the roster.
3. Import stories. [`samples/stories.csv`](samples/stories.csv) shows the format: `key,title,description`.
4. Start the grooming session and share the host screen.
5. Players open `/join`, enter the room code and pick their name.

For a retro, open a sprint from the setup page and start its retro.

Live rooms are held in the server's memory, so do not restart the server during a meeting.

## Jira extension (optional)

The extension works on Jira Cloud boards in Chrome or Edge.

1. Run `pnpm --filter @sprint-raid/extension build`.
2. Open the browser's extensions page, turn on Developer mode and load `apps/extension/dist` as an
   unpacked extension.
3. Copy the facilitator link from the setup page and paste it into the extension.
4. Open a Jira board and press **SR**. Pick the meeting, the sprint and the stories, then start.

The panel can also sync a sprint's status, send its stories as backlog, or create a matching sprint.

## Project layout

This is a pnpm workspace, written in TypeScript.

| Folder | What it holds |
|---|---|
| `apps/web` | Next.js app: setup, host and player screens |
| `apps/server` | Express API, Socket.IO live rooms and Postgres access |
| `apps/extension` | Browser extension for Jira |
| `packages/game` | Game rules shared by the web app and server |

The server decides every game step with the rules in `packages/game`, and sends each player only what
they may see. See the [server README](apps/server/README.md) for its structure and API.

## Development

| Command | What it does |
|---|---|
| `pnpm test` | Runs all tests. Postgres must be running. |
| `pnpm typecheck` | Checks types in every package |
| `pnpm lint` | Lints the web app |
| `pnpm build` | Builds the web app and extension |

Server tests use a separate database, `sprint_raid_test`, and reset it on each run.

To host Sprint Raid, follow the [deploy guide](docs/deploy.md).
