alter table stories add column source text not null default 'csv' check (source in ('csv', 'jira'));
create unique index stories_team_jira_key on stories (team_id, ext_key) where source = 'jira';
