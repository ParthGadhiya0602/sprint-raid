-- Marks demo data created by scripts/seed.ts so re-running the seed replaces only that data.
alter table teams add column seed boolean not null default false;
