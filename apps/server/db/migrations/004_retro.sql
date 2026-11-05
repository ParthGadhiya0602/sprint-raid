alter table sessions add column sprint_id uuid references sprints(id) on delete cascade;

create table hindsight_results (
  session_id uuid not null references sessions(id) on delete cascade,
  story_id uuid not null references stories(id) on delete cascade,
  value text,
  votes jsonb not null,
  primary key (session_id, story_id)
);

create table oracle_results (
  session_id uuid not null references sessions(id) on delete cascade,
  member_id uuid not null references roster_members(id) on delete cascade,
  points int not null,
  exact_hits int not null,
  primary key (session_id, member_id)
);

create table shoutouts (
  id uuid primary key,
  session_id uuid not null references sessions(id) on delete cascade,
  from_id uuid not null references roster_members(id) on delete cascade,
  to_id uuid not null references roster_members(id) on delete cascade,
  text text not null,
  created_at timestamptz not null default now()
);

create table retro_cards (
  id uuid primary key,
  session_id uuid not null references sessions(id) on delete cascade,
  column_key text not null check (column_key in ('well', 'notWell', 'try')),
  text text not null,
  author_id uuid not null references roster_members(id) on delete cascade,
  anonymous boolean not null,
  dots int not null default 0,
  created_at timestamptz not null default now()
);

create table action_items (
  id uuid primary key,
  team_id uuid not null references teams(id) on delete cascade,
  session_id uuid not null references sessions(id) on delete cascade,
  text text not null,
  owner_id uuid references roster_members(id) on delete set null,
  card_id uuid,
  done boolean,
  reviewed_in uuid references sessions(id) on delete set null,
  created_at timestamptz not null default now()
);
