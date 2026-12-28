# Start meetings from the Jira extension with chosen stories

Status: approved 2026-12-28; web story order and full list added on request the same day

## Why

Today the SR panel sends a whole Jira sprint, and the facilitator then starts the meeting in the web app.
Grooming always loads every unestimated story and a retro loads every done story.
The facilitator wants to choose the meeting and its stories in Jira, then start.

## Goals

- Pick the activity in the panel: Grooming, Retro or Sync sprint.
- Tick specific stories for Grooming and Retro.
- Start opens the host screen, limited to those stories.

## Non-goals

- New meeting types (planning, standup).
- A per-meeting story picker in the web app. It can reuse the same server work later.
- Writing anything to Jira.

## Approaches

1. **Start from Jira (chosen).** The panel picks activity and stories; the session stores them. Needs a migration.
2. Pick in the web app. Also covers CSV teams, but adds a step and gives the extension no story selector.
3. Filter in the extension only. No server change, but sessions would still load stories nobody picked.

Option 1 was chosen because the meeting should be decided in the extension.

## Panel

Activity, then sprint, then a searchable story list showing key, title, points and status.

| Activity | Pre-ticked | Can be ticked | Start |
|---|---|---|---|
| Grooming | Not done and no Jira points | Any story, at least one | Imports the ticked stories, opens a grooming room |
| Retro | Done | Done stories only, zero allowed | Creates or syncs the whole sprint, opens a retro room |
| Sync sprint | No list | - | Updates done status, as today |

- "Send as backlog" and "Create sprint" stay as secondary actions and still send the whole sprint.
- Changing the activity or sprint resets the ticks. Search only hides rows; it never changes ticks.
- The host screen opens in a new tab with the facilitator key in the URL fragment. The web app already
  stores that key and removes it from the address bar. The key never reaches the Jira page.

## Server

- Migration 007 adds nullable `sessions.story_ids uuid[]`. Null means today's behaviour, so the web flow is unchanged.
- `POST /stories/import-jira` also returns the story id for each key.
- `POST /sessions` and `POST /sprints/:sprintId/retro` accept optional `storyIds` (max 500).
  Stories outside the team, or not done in that sprint for a retro, return 400.
- A grooming room loads the chosen stories in the order sent, including ones that already have points.
  If the server restarts, stories already agreed in that session are left out.
- A retro room limits the hindsight vote to the chosen stories. Boss HP still uses the whole sprint.

## Web app: story order and full list

- Migration 008 adds `stories.position`. Every story list, the CSV export and web-started grooming use it.
- `POST /stories/order` takes story ids in their new order (max 5000) and re-uses the positions they already hold.
- The setup page list can be reordered by dragging or with up/down buttons, and "Show all" reveals every story.
- The host lobby fight card also gets "Show all". A room already open keeps the order it started with.
- Meetings started from the extension follow Jira's order.

## Behaviour to know

- Agreeing new points on an already estimated story replaces its points in Sprint Raid, not in Jira.
- If a retro has to create the sprint first, committed HP is the sprint's scope at that moment.
- Starting is several requests. If a later one fails, imported stories or the synced sprint stay, and retrying is safe.

## Tests

- Server: chosen stories only, order kept, no `storyIds` behaves as before, foreign and not-done stories rejected,
  restart leaves out agreed stories, boss HP unaffected by the selection.
- Extension: default ticks per activity, and the request sequence for each Start.
- Manual: one grooming and one retro from a real Jira board.
