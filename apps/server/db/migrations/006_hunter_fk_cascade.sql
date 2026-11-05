-- The week 1 FK had no delete action, so deleting a team (or a roster member) failed once it had a Risk Hunter result.
alter table risk_hunter_results drop constraint risk_hunter_results_hunter_member_id_fkey;
alter table risk_hunter_results add constraint risk_hunter_results_hunter_member_id_fkey
  foreign key (hunter_member_id) references roster_members(id) on delete cascade;
