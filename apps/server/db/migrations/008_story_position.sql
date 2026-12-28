-- The facilitator's story order. New stories get the next number, so they go last.
alter table stories add column position bigserial;
update stories s set position = o.rn
from (select id, row_number() over (order by created_at, position) as rn from stories) o
where o.id = s.id;
