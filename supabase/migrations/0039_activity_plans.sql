-- Agenda: plan any kind of movement (running, strength, pilates, mobility,
-- walking, swimming and the rest), see what the squad has planned and join in.
--
-- activity_plans: one planned moment of one member. `shared` = the squad sees it.
-- activity_plan_participants: members who join a plan (invited or by themselves).

create table public.activity_plans (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.challenges (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  activity_type text not null check (activity_type in ('run', 'walk', 'cycle', 'strength', 'hiit', 'yoga', 'pilates', 'swim', 'other')),
  title text check (title is null or char_length(title) between 1 and 60),
  plan_date date not null,
  start_time time,
  duration_minutes int not null default 45 check (duration_minutes between 5 and 600),
  shared boolean not null default true,
  created_at timestamptz not null default now()
);

create index activity_plans_challenge_date_idx on public.activity_plans (challenge_id, plan_date);

create table public.activity_plan_participants (
  plan_id uuid not null references public.activity_plans (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (plan_id, user_id)
);

alter table public.activity_plans enable row level security;
alter table public.activity_plan_participants enable row level security;

-- Plans: you see your own, and the shared plans of your squad.
create policy "activity plans: read own or shared" on public.activity_plans
  for select to authenticated
  using (user_id = auth.uid() or (shared and public.is_member(challenge_id)));

create policy "activity plans: insert own" on public.activity_plans
  for insert to authenticated
  with check (user_id = auth.uid() and public.is_member(challenge_id));

create policy "activity plans: update own" on public.activity_plans
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.is_member(challenge_id));

create policy "activity plans: delete own" on public.activity_plans
  for delete to authenticated
  using (user_id = auth.uid());

-- Participants: visible when the plan is visible to you.
create policy "plan participants: read" on public.activity_plan_participants
  for select to authenticated
  using (exists (
    select 1 from public.activity_plans p
    where p.id = plan_id and (p.user_id = auth.uid() or (p.shared and public.is_member(p.challenge_id)))
  ));

-- You join a shared plan of your squad yourself, or the plan's owner invites a squad member.
create policy "plan participants: join or invite" on public.activity_plan_participants
  for insert to authenticated
  with check (exists (
    select 1 from public.activity_plans p
    join public.memberships m on m.challenge_id = p.challenge_id and m.user_id = activity_plan_participants.user_id
    where p.id = plan_id
      and (
        (activity_plan_participants.user_id = auth.uid() and p.shared and public.is_member(p.challenge_id))
        or p.user_id = auth.uid()
      )
  ));

-- You leave a plan yourself, or the owner takes someone off.
create policy "plan participants: leave or remove" on public.activity_plan_participants
  for delete to authenticated
  using (
    user_id = auth.uid()
    or exists (select 1 from public.activity_plans p where p.id = plan_id and p.user_id = auth.uid())
  );
