create table teams (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  scale_id text not null check (scale_id in ('fibonacci', 'tshirt')),
  facilitator_key_hash text not null,
  created_at timestamptz not null default now()
);

create table roster_members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);
create unique index roster_members_team_name on roster_members (team_id, lower(name));

create table stories (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  ext_key text,
  title text not null,
  description text not null default '',
  agreed_points text,
  created_at timestamptz not null default now()
);

create table sessions (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  kind text not null check (kind in ('grooming', 'retro')),
  code char(6) unique not null,
  showdown_threshold int not null default 2,
  created_at timestamptz not null default now(),
  ended_at timestamptz
);

create table story_results (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions(id) on delete cascade,
  story_id uuid not null references stories(id) on delete cascade,
  first_votes jsonb not null,
  final_votes jsonb not null,
  agreed_points text,
  parked boolean not null default false,
  showdowns int not null,
  created_at timestamptz not null default now()
);

create table risk_hunter_results (
  session_id uuid primary key references sessions(id) on delete cascade,
  hunter_member_id uuid not null references roster_members(id),
  risk_raised text,
  risk_was_real boolean not null,
  guesses jsonb not null,
  points jsonb not null
);
