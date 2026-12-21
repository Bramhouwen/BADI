-- Controle voor de laatste ronde (na migraties 0035 en 0036). Alleen lezen.
-- Draai in Supabase > SQL Editor.

-- 1. Per lid: welke regel staat klaar, met welke kans, en is er deze week al gedraaid?
select
  p.display_name as naam,
  f.category as niveau,
  f.chance as kans_procent,
  f.created_at as ingesteld_op,
  f.used_at as gebruikt_op,
  (select s.prize_brand || ' ' || s.prize_name from public.wheel_spins s where s.id = f.used_spin) as gewonnen,
  exists (
    select 1 from public.wheel_spins s
    where s.user_id = f.user_id and s.week_start = public.wheel_week_start(f.challenge_id)
  ) as deze_week_al_gedraaid
from public.wheel_forced_levels f
join public.profiles p on p.id = f.user_id
order by f.created_at desc;

-- 2. Per lid: welke jackpotprijzen kan diegene nog krijgen? Merken die iemand al heeft staan onderaan.
select
  p.display_name as naam,
  pr.brand as merk,
  pr.name as product,
  pr.active as actief,
  pr.stock as voorraad,
  exists (
    select 1 from public.wheel_spins s
    where s.user_id = m.user_id and s.prize_id is not null and lower(s.prize_brand) = lower(pr.brand)
  ) as merk_al_gewonnen
from public.prizes pr
join public.memberships m on m.challenge_id = pr.challenge_id
join public.profiles p on p.id = m.user_id
where pr.category = 'jackpot'
  and pr.active and pr.stock > 0
  and not exists (select 1 from public.wheel_spins s where s.user_id = m.user_id and s.prize_id = pr.id)
order by p.display_name, merk_al_gewonnen, pr.brand;
