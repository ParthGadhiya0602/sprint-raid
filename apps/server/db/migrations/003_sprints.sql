create table sprints (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  name text not null,
  source text not null check (source in ('manual', 'jira')),
  jira_sprint_id int,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  committed_hp int not null,
  created_at timestamptz not null default now()
);
create unique index sprints_team_jira_sprint on sprints (team_id, jira_sprint_id) where jira_sprint_id is not null;

create table sprint_stories (
  sprint_id uuid not null references sprints(id) on delete cascade,
  story_id uuid not null references stories(id) on delete cascade,
  points text,
  done_at timestamptz,
  primary key (sprint_id, story_id)
);
