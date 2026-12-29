import { addDays, type DateKey } from "./dates";
import { MOVE_TILES, activityMeta } from "./fitness";

/** One planned moment of movement in the agenda. */
export interface ActivityPlan {
  id: string;
  challenge_id: string;
  user_id: string;
  activity_type: string;
  title: string | null;
  plan_date: DateKey;
  start_time: string | null;
  duration_minutes: number;
  shared: boolean;
  created_at: string;
}

export interface PlanParticipant {
  plan_id: string;
  user_id: string;
}

/** The kinds of movement you can plan, in the order of the Beweging page. */
export const PLAN_TYPES = MOVE_TILES.map((t) => ({ key: t.key, label: t.label, photo: t.photo, position: t.position }));

export const PLAN_DURATIONS = [15, 20, 30, 45, 60, 75, 90] as const;

/** Monday to Sunday of the week that contains `day`. */
export function weekDays(day: DateKey): DateKey[] {
  const weekday = (new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7;
  const monday = addDays(day, -weekday);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

/** "07:30" from a Postgres time ("07:30:00"), or null. */
export function shortTime(time: string | null): string | null {
  return time ? time.slice(0, 5) : null;
}

/** Title shown on a card: the own title, or the activity's name. */
export function planTitle(plan: Pick<ActivityPlan, "title" | "activity_type">): string {
  if (plan.title) return plan.title;
  return PLAN_TYPES.find((t) => t.key === plan.activity_type)?.label ?? activityMeta(plan.activity_type).label;
}

/** Photo for a plan card: the tile photo of its kind of movement. */
export function planPhoto(activityType: string): { src: string; position?: string } {
  const tile = PLAN_TYPES.find((t) => t.key === activityType);
  return tile ? { src: tile.photo, position: tile.position } : { src: "/photos/leven/beweging/kracht.jpg" };
}

/** Plans sorted by day, then time (plans without a time last on their day). */
export function sortPlans<T extends Pick<ActivityPlan, "plan_date" | "start_time" | "created_at">>(plans: T[]): T[] {
  return [...plans].sort((a, b) => {
    if (a.plan_date !== b.plan_date) return a.plan_date < b.plan_date ? -1 : 1;
    const ta = a.start_time ?? "99";
    const tb = b.start_time ?? "99";
    if (ta !== tb) return ta < tb ? -1 : 1;
    return a.created_at < b.created_at ? -1 : 1;
  });
}
