-- The squad moves from the Winter Arc to the Amsterdam Marathon.
-- The same challenge row gets the new name and period, so chat, Wall,
-- Kitchen, history and memberships all stay. The Winter Arc Wrapped in the
-- app uses its own fixed period (01-11 to 31-12-2026, WINTER_ARC in
-- src/lib/constants.ts) and keeps working.
--
-- Changed: only the challenge named 'Winter Arc 2026' with the most members
-- (the real squad, not an empty test squad).

update public.challenges c
set name = 'Marathon Amsterdam 2027',
    start_date = date '2026-12-29',
    end_date = date '2027-10-31'
where c.id = (
  select ch.id
  from public.challenges ch
  join public.memberships m on m.challenge_id = ch.id
  where ch.name = 'Winter Arc 2026'
  group by ch.id
  order by count(*) desc, ch.created_at
  limit 1
);

-- Check: the squad's challenge now reads the marathon.
select c.name, c.start_date, c.end_date, count(m.user_id) as leden
from public.challenges c
left join public.memberships m on m.challenge_id = c.id
group by c.id
order by leden desc;
