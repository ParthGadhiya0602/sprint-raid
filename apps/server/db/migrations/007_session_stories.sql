-- Stories picked for a session, in meeting order. Null: grooming takes every unestimated story, a retro every done one.
alter table sessions add column story_ids uuid[];
