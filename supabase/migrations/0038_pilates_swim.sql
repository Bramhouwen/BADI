-- Beweging: pilates and swimming become their own activity types, next to
-- running, walking, cycling, strength, HIIT, yoga/mobility and other.
-- Only the check constraints on activity_type change; existing rows stay valid.

alter table public.workout_templates drop constraint if exists workout_templates_activity_type_check;
alter table public.workout_templates
  add constraint workout_templates_activity_type_check
  check (activity_type in ('run', 'walk', 'cycle', 'strength', 'hiit', 'yoga', 'pilates', 'swim', 'other'));

alter table public.workout_sessions drop constraint if exists workout_sessions_activity_type_check;
alter table public.workout_sessions
  add constraint workout_sessions_activity_type_check
  check (activity_type in ('run', 'walk', 'cycle', 'strength', 'hiit', 'yoga', 'pilates', 'swim', 'other'));
