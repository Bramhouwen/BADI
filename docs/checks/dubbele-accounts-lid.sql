-- Beide Daphne-accounts naast elkaar: e-mail, squad en hoeveel data erin zit. Alleen lezen.
select
  u.id,
  u.email,
  u.created_at as account_sinds,
  u.last_sign_in_at as laatst_ingelogd,
  m.challenge_id is not null as in_squad,
  (select count(*) from public.daily_checkins c where c.user_id = u.id) as checkins,
  (select count(*) from public.wall_posts w where w.user_id = u.id) as wall_posts,
  (select count(*) from public.wheel_spins s where s.user_id = u.id) as weekrad_draaien
from auth.users u
join public.profiles p on p.id = u.id
left join public.memberships m on m.user_id = u.id
where p.display_name ilike 'daphne%'
order by u.created_at;
