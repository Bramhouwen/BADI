"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getSquad, requireContext } from "@/lib/data";
import { friendlyError } from "@/lib/errors";
import { isValidDateKey } from "@/lib/dates";
import { ACTIVITY_TYPE_KEYS, type ActivityType } from "@/lib/fitness";
import type { ActionResult } from "@/lib/types";

const planSchema = z.object({
  activity_type: z.enum(ACTIVITY_TYPE_KEYS as [ActivityType, ...ActivityType[]]),
  title: z.string().trim().max(60).optional(),
  plan_date: z.string().refine(isValidDateKey, "Kies een geldige datum."),
  start_time: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Kies een geldige tijd.")
    .optional()
    .or(z.literal("")),
  duration_minutes: z.number().int().min(5).max(600),
  shared: z.boolean(),
  invite: z.array(z.string().uuid()).max(3),
});

export type PlanInput = z.input<typeof planSchema>;

function revalidateAgenda() {
  revalidatePath("/fitness");
  revalidatePath("/fitness/agenda");
  revalidatePath("/");
}

/** Put a moment of movement in the agenda, optionally with squad members invited. */
export async function createPlan(input: PlanInput): Promise<ActionResult<{ id: string; date: string }>> {
  const parsed = planSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Controleer je invoer." };
  const ctx = await requireContext();
  const supabase = await createClient();
  const p = parsed.data;

  const { data, error } = await supabase
    .from("activity_plans")
    .insert({
      challenge_id: ctx.challenge.id,
      user_id: ctx.userId,
      activity_type: p.activity_type,
      title: p.title ? p.title : null,
      plan_date: p.plan_date,
      start_time: p.start_time ? p.start_time : null,
      duration_minutes: p.duration_minutes,
      shared: p.shared,
    })
    .select("id")
    .single();
  if (error || !data) return { ok: false, error: friendlyError(error) };

  // Only squad members can be invited, and only to a plan the squad can see.
  if (p.shared && p.invite.length > 0) {
    const members = new Set((await getSquad(ctx.challenge.id)).map((m) => m.user_id));
    const rows = p.invite.filter((id) => id !== ctx.userId && members.has(id)).map((user_id) => ({ plan_id: data.id as string, user_id }));
    if (rows.length > 0) {
      const { error: inviteError } = await supabase.from("activity_plan_participants").insert(rows);
      if (inviteError) return { ok: false, error: friendlyError(inviteError) };
    }
  }

  revalidateAgenda();
  return { ok: true, data: { id: data.id as string, date: p.plan_date } };
}

/** Join a shared plan of someone in the squad, or leave it again. */
export async function setJoined(planId: string, joined: boolean): Promise<ActionResult> {
  if (!z.string().uuid().safeParse(planId).success) return { ok: false, error: "Onbekende activiteit." };
  const ctx = await requireContext();
  const supabase = await createClient();
  const { error } = joined
    ? await supabase.from("activity_plan_participants").insert({ plan_id: planId, user_id: ctx.userId })
    : await supabase.from("activity_plan_participants").delete().eq("plan_id", planId).eq("user_id", ctx.userId);
  if (error) return { ok: false, error: friendlyError(error) };
  revalidateAgenda();
  return { ok: true };
}

/** Remove one of your own plans. */
export async function deletePlan(planId: string): Promise<ActionResult> {
  if (!z.string().uuid().safeParse(planId).success) return { ok: false, error: "Onbekende activiteit." };
  const ctx = await requireContext();
  const supabase = await createClient();
  const { error } = await supabase.from("activity_plans").delete().eq("id", planId).eq("user_id", ctx.userId);
  if (error) return { ok: false, error: friendlyError(error) };
  revalidateAgenda();
  return { ok: true };
}
