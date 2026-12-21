-- Hoofdprijzen van het Weekrad: wat staat er nu in de pot en wie kan het nog winnen.
-- Alleen lezen. Draai in Supabase > SQL Editor.
--
-- Niveaus: jackpot = Jackpot, large = Lifestyle Prize.
-- Regels uit de app:
--   * een prijs doet alleen mee als hij actief is en voorraad heeft;
--   * het rad geeft een lid nooit opnieuw precies hetzelfde product (0028);
--   * een ander product van een merk dat iemand al heeft kan wel vallen,
--     maar dan mag die opnieuw draaien of ruilen (0027).

with leden as (
  select m.challenge_id, p.id as user_id, p.display_name
  from public.memberships m
  join public.profiles p on p.id = m.user_id
),
gewonnen as (
  select s.prize_id, s.user_id, p.display_name, s.status, s.week_start
  from public.wheel_spins s
  join public.profiles p on p.id = s.user_id
  where s.prize_id is not null
)
select
  case pr.category when 'jackpot' then 'Jackpot' else 'Lifestyle Prize' end as niveau,
  pr.brand as merk,
  pr.name as product,
  pr.active as actief,
  pr.stock as voorraad,
  pr.weekly_max as max_per_week,
  pr.weight as gewicht_binnen_niveau,
  coalesce((
    select string_agg(g.display_name || ' (' || g.status || ', week ' || to_char(g.week_start, 'DD-MM') || ')', ', ' order by g.week_start)
    from gewonnen g where g.prize_id = pr.id
  ), '-') as al_gewonnen_door,
  case when pr.active and pr.stock > 0 then coalesce((
    select string_agg(l.display_name, ', ' order by l.display_name)
    from leden l
    where l.challenge_id = pr.challenge_id
      and not exists (select 1 from gewonnen g where g.prize_id = pr.id and g.user_id = l.user_id)
  ), 'niemand meer') else 'doet niet mee' end as nog_te_winnen_voor
from public.prizes pr
where pr.category in ('jackpot', 'large')
order by
  case pr.category when 'jackpot' then 1 else 2 end,
  pr.active desc,
  pr.brand, pr.name;
