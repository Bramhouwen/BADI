-- ---------------------------------------------------------------------------
-- 0036: een eigen kans op een niveau voor iemands volgende draai
--
-- Bouwt voort op 0035. Een regel heeft nu een kans in procenten:
--   * 100: de draai komt zeker op dat niveau uit (zoals Anne in 0035);
--   * lager, bijvoorbeeld 20: met die kans komt de draai op dat niveau uit.
--     Anders draait het rad over de andere niveaus, in hun gewone verhouding.
--     Zo is de kans op dat niveau precies het ingestelde percentage.
-- De regel geldt voor één draai, of die nu op het niveau uitkomt of niet.
-- Heeft het niveau voor dit lid niets meer, dan draait het rad gewoon en
-- blijft de regel staan.
--
-- Onderaan: Irene, Daphne en Bram 20% kans op de jackpot in hun laatste ronde.
-- ---------------------------------------------------------------------------

alter table public.wheel_forced_levels
  add column if not exists chance int not null default 100 check (chance between 1 and 100);

create or replace function public.spin_wheel(p_challenge uuid)
returns public.wheel_spins
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_week date;
  v_category text;
  v_total int;
  v_pick int;
  v_prize public.prizes;
  v_challenge text;
  v_spin public.wheel_spins;
  v_row record;
  v_forced public.wheel_forced_levels;
  v_hit boolean := false;
  v_skip text;
begin
  if v_user is null or not public.is_member(p_challenge) then
    raise exception 'NOT_MEMBER';
  end if;

  -- One spin at a time per challenge: stock and weekly caps stay correct.
  perform pg_advisory_xact_lock(hashtext('wheel:' || p_challenge::text));

  v_week := public.wheel_week_start(p_challenge);
  if exists (select 1 from public.wheel_spins where user_id = v_user and week_start = v_week) then
    raise exception 'ALREADY_SPUN';
  end if;

  insert into public.wheel_categories (challenge_id, key, weight)
  select p_challenge, d.key, d.weight
  from (values ('small', 35), ('medium', 20), ('large', 8), ('jackpot', 2), ('challenge', 35)) as d(key, weight)
  on conflict do nothing;

  -- Step 0: a rule for this member, if the admin set one and the level still
  -- has something this member can win.
  select * into v_forced
  from public.wheel_forced_levels f
  where f.challenge_id = p_challenge and f.user_id = v_user and f.used_at is null
  order by f.created_at
  limit 1;

  if v_forced.user_id is not null
     and not (v_forced.category = 'challenge'
              or exists (select 1 from public.wheel_available_for(p_challenge, v_week, v_user) a
                         where a.category = v_forced.category)) then
    v_forced := null;
  end if;

  if v_forced.user_id is not null then
    v_hit := random() * 100 < v_forced.chance;
    if v_hit then
      v_category := v_forced.category;
    else
      -- Missed: the other levels share the rest in their usual ratio.
      v_skip := v_forced.category;
    end if;
  end if;

  -- Step 1: a level, by its chance, among those that have something to win.
  if v_category is null then
    select coalesce(sum(c.weight), 0) into v_total
    from public.wheel_categories c
    where c.challenge_id = p_challenge and c.weight > 0
      and c.key is distinct from v_skip
      and (c.key = 'challenge' or exists (select 1 from public.wheel_available_for(p_challenge, v_week, v_user) a where a.category = c.key));

    if v_total = 0 then
      v_category := 'challenge';
    else
      v_pick := floor(random() * v_total)::int;
      for v_row in
        select c.key, c.weight
        from public.wheel_categories c
        where c.challenge_id = p_challenge and c.weight > 0
          and c.key is distinct from v_skip
          and (c.key = 'challenge' or exists (select 1 from public.wheel_available_for(p_challenge, v_week, v_user) a where a.category = c.key))
        order by array_position(array['small', 'medium', 'large', 'jackpot', 'challenge'], c.key)
      loop
        if v_pick < v_row.weight then
          v_category := v_row.key;
          exit;
        end if;
        v_pick := v_pick - v_row.weight;
      end loop;
    end if;
  end if;

  -- Step 2: one prize in that level by product weight, or a challenge.
  if v_category = 'challenge' then
    v_challenge := (array['energizer', 'buddy', 'recipe', 'lunch', 'relax'])[1 + floor(random() * 5)::int];
    insert into public.wheel_spins (challenge_id, user_id, week_start, category, challenge_key, status)
    values (p_challenge, v_user, v_week, 'challenge', v_challenge, 'challenge')
    returning * into v_spin;
  else
    -- Weighted random pick: the smallest -ln(u) / weight wins. When a rule
    -- put the spin on this level, a brand this member does not have yet goes
    -- first, so the prize is no duplicate that invites a respin off the level.
    select * into v_prize
    from public.wheel_available_for(p_challenge, v_week, v_user) a
    where a.category = v_category
    order by
      (v_hit and exists (
        select 1 from public.wheel_spins s
        where s.user_id = v_user and s.prize_id is not null and lower(s.prize_brand) = lower(a.brand)
      )),
      -ln(1 - random()) / a.weight
    limit 1;

    update public.prizes set stock = stock - 1, updated_at = now()
    where id = v_prize.id and stock > 0;
    if not found then
      raise exception 'OUT_OF_STOCK';
    end if;

    insert into public.wheel_spins (challenge_id, user_id, week_start, category, prize_id, prize_brand, prize_name, cost_cents, status)
    values (p_challenge, v_user, v_week, v_category, v_prize.id, v_prize.brand, v_prize.name,
            greatest(0, v_prize.cost_cents + v_prize.shipping_cents - v_prize.sponsored_cents), 'won')
    returning * into v_spin;
  end if;

  -- The rule is used up by this spin, hit or miss.
  if v_forced.user_id is not null then
    update public.wheel_forced_levels
    set used_at = now(), used_spin = v_spin.id
    where challenge_id = v_forced.challenge_id and user_id = v_forced.user_id
      and created_at = v_forced.created_at and used_at is null;
  end if;

  return v_spin;
end;
$$;

revoke all on function public.spin_wheel(uuid) from public, anon;
grant execute on function public.spin_wheel(uuid) to authenticated;

-- Laatste ronde: Irene, Daphne en Bram 20% kans op de jackpot.
-- Alleen accounts die in de squad zitten (dus niet Daphnes lege tweede account).
insert into public.wheel_forced_levels (challenge_id, user_id, category, chance)
select m.challenge_id, m.user_id, 'jackpot', 20
from public.memberships m
join public.profiles p on p.id = m.user_id
where p.display_name ilike 'irene%'
   or p.display_name ilike 'daphne%'
   or p.display_name ilike 'bram%'
on conflict do nothing;
