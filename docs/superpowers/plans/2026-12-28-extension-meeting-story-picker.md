# Extension meeting and story picker: implementation plan

**Spec:** `docs/superpowers/specs/2026-12-28-extension-meeting-story-picker-design.md`

- [x] **1. Server: chosen stories.** Migration `007_session_stories.sql`; optional `storyIds` on session and retro
  creation; `import-jira` returns `stories: {key,id}[]`; grooming and retro rooms load only the chosen stories.
- [x] **2. Server: story order.** Migration `008_story_position.sql`; `POST /stories/order`; lists sort by `position`.
- [x] **3. Extension.** `shared/meeting.ts` (tick rules), `background/requests.ts` (request sequences),
  `content/board-panel.ts` (activity, story list, Start).
- [x] **4. Web.** Reorder and "Show all" on the setup page; "Show all" in the host lobby.
- [ ] **5. Check.** All tests, typecheck, lint, builds, a browser pass on the web changes, README API table.
