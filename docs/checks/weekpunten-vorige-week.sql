-- Weekpunten en bonus per lid voor de week van maandag 23-11-2026 t/m zondag 29-11-2026,
-- volgens dezelfde regels als de app (src/lib/checkin-plan.ts). Alleen lezen.
with wk as (select date '2026-11-23' as s, date '2026-11-29' as e),
leden as (
  select mb.user_id, p.display_name as naam
  from public.memberships mb
  join public.profiles p on p.id = mb.user_id
),
ci as (
  select c.user_id, c.checkin_date, c.activities
  from public.daily_checkins c, wk
  where c.checkin_date between wk.s and wk.e
),
jokers as (
  select j.user_id, j.exception_date
  from public.alcohol_exceptions j, wk
  where j.exception_date between wk.s and wk.e
),
dagen as (
  select l.user_id, g.dag::date as dag
  from leden l, wk, generate_series(wk.s, wk.e, interval '1 day') as g(dag)
),
per_dag as (
  select d.user_id, d.dag,
    (select count(*) from unnest(array['hydration', 'nutrition', 'protein', 'recovery']) h where h = any(coalesce(ci.activities, '{}'))) as vier_gewoontes,
    case when 'alcohol' = any(coalesce(ci.activities, '{}')) or j.user_id is not null then 1 else 0 end as geen_alcohol,
    case when 'run' = any(coalesce(ci.activities, '{}')) then 1 else 0 end as run,
    case when 'strength' = any(coalesce(ci.activities, '{}')) then 1 else 0 end as kracht,
    coalesce(s.steps, case when 'steps' = any(coalesce(ci.activities, '{}')) then 10000 else 0 end) as stappen,
    ci.user_id is not null as ingecheckt,
    j.user_id is not null as joker
  from dagen d
  left join ci on ci.user_id = d.user_id and ci.checkin_date = d.dag
  left join jokers j on j.user_id = d.user_id and j.exception_date = d.dag
  left join public.step_logs s on s.user_id = d.user_id and s.log_date = d.dag
),
week as (
  select user_id,
    sum(vier_gewoontes + geen_alcohol)::int as gewoontes,
    sum(stappen)::int as stappen_totaal,
    least(7, sum(stappen)::int / 10000) as stappen_punten,
    least(3, sum(run))::int as hardlopen,
    least(3, sum(kracht))::int as kracht,
    count(*) filter (where ingecheckt)::int as dagen_ingecheckt,
    count(*) filter (where joker)::int as jokers
  from per_dag
  group by user_id
),
bonus as (
  select l.user_id,
    least(3, (select count(distinct (w.created_at at time zone 'Europe/Amsterdam')::date) from public.wall_posts w, wk
              where w.user_id = l.user_id and (w.created_at at time zone 'Europe/Amsterdam')::date between wk.s and wk.e))::int as wall_dagen,
    (select count(*) from public.recipes r, wk
      where r.user_id = l.user_id and (r.created_at at time zone 'Europe/Amsterdam')::date between wk.s and wk.e) > 0 as recept,
    exists (select 1 from public.wheel_spins sp, wk
      where sp.user_id = l.user_id and sp.week_start = wk.s and sp.challenge_completed_at is not null) as weekchallenge
  from leden l
)
select l.naam,
  w.gewoontes, w.stappen_totaal, w.stappen_punten, w.hardlopen, w.kracht,
  w.gewoontes + w.stappen_punten + w.hardlopen + w.kracht as weekpunten,
  b.wall_dagen, b.recept, (w.stappen_totaal >= 70000) as stappendoel, b.weekchallenge,
  5 * (b.wall_dagen + b.recept::int + (w.stappen_totaal >= 70000)::int + b.weekchallenge::int) as bonuspunten,
  w.gewoontes + w.stappen_punten + w.hardlopen + w.kracht
    + 5 * (b.wall_dagen + b.recept::int + (w.stappen_totaal >= 70000)::int + b.weekchallenge::int) as totaal,
  w.dagen_ingecheckt, w.jokers
from leden l
join week w on w.user_id = l.user_id
join bonus b on b.user_id = l.user_id
order by totaal desc;
