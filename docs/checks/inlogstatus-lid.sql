-- Inlogstatus van een lid (hier Daphne). Alleen lezen.
-- Draai in de SQL Editor van Supabase.
select
  p.display_name as naam,
  u.email,
  u.created_at as account_sinds,
  u.last_sign_in_at as laatst_ingelogd,
  u.email_confirmed_at is not null as email_bevestigd,
  coalesce(u.encrypted_password, '') <> '' as heeft_wachtwoord,
  u.banned_until as geblokkeerd_tot,
  u.raw_app_meta_data -> 'providers' as inlogmethodes,
  u.recovery_sent_at as laatste_herstelmail,
  u.confirmation_sent_at as laatste_bevestigingsmail
from auth.users u
join public.profiles p on p.id = u.id
where p.display_name ilike 'daphne%';
