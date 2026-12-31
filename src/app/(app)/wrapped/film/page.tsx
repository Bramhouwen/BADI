import { Suspense } from "react";
import Link from "next/link";
import { Clapperboard } from "lucide-react";
import { WINTER_ARC } from "@/lib/constants";
import { getSquad, requireContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { signedUrlMap } from "@/lib/storage";
import { addDays, formatDateNl, todayKey, wrappedStatus } from "@/lib/dates";
import { computeWrapped, crownCounts, wheelSummary } from "@/lib/wrapped";
import { BACKDROP_SCENES, applyPicks, pickBackdrops, sumSteps, type FilmData } from "@/lib/wrapped-film";
import { firstName } from "@/lib/utils";
import { isDemo } from "@/lib/demo";
import { Page, PageTitle } from "@/components/ui/page";
import { PageSkeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import type { DailyCheckin, Recipe, WallPost } from "@/lib/types";
import { WrappedFilm } from "./wrapped-film";

export const metadata = { title: "Winter Arc-film" };

async function Content({ searchParams }: { searchParams: Promise<{ preview?: string | string[] }> }) {
  const sp = await searchParams;
  const ctx = await requireContext();
  const now = new Date();
  const today = todayKey(now, ctx.challenge.timezone);
  const arc = { ...ctx.challenge, ...WINTER_ARC };
  const status = wrappedStatus(arc, now);
  const isAdmin = ctx.membership.role === "admin" || isDemo();
  // Before the finale only the admin can look at it, with ?preview=1.
  if (status === "not_yet" && !(isAdmin && sp.preview === "1")) {
    return (
      <Page>
        <PageTitle title="Winter Arc-film" back="/wrapped" />
        <EmptyState
          icon={Clapperboard}
          title="De film komt na de finale"
          body={`Vanaf ${formatDateNl(arc.end_date)} staat hier jullie film over de Winter Arc.`}
          action={
            <Link href="/wrapped">
              <Button variant="secondary">Naar Wrapped</Button>
            </Link>
          }
        />
      </Page>
    );
  }

  const supabase = await createClient();
  const { start_date: start, end_date: end } = arc;
  const [squad, { data: checkinRows }, { data: postRows }, { data: recipeRows }, { data: stepRows }, { data: spinRows }, { data: awardRows }, { data: complimentCount }] = await Promise.all([
    getSquad(ctx.challenge.id),
    supabase.from("daily_checkins").select("user_id, checkin_date, activities").eq("challenge_id", ctx.challenge.id),
    supabase.from("wall_posts").select("id, user_id, image_path, caption, created_at").eq("challenge_id", ctx.challenge.id).order("created_at", { ascending: false }),
    supabase.from("recipes").select("user_id, created_at, by_coach").eq("challenge_id", ctx.challenge.id),
    supabase.from("step_logs").select("user_id, log_date, steps").eq("challenge_id", ctx.challenge.id).gte("log_date", start).lte("log_date", end),
    supabase.from("wheel_spins").select("user_id, category, prize_brand, prize_name, challenge_completed_at").eq("challenge_id", ctx.challenge.id),
    supabase.from("super_badi_awards").select("user_ids").eq("challenge_id", ctx.challenge.id),
    supabase.rpc("group_compliment_count"),
  ]);

  const posts = ((postRows ?? []) as Pick<WallPost, "id" | "user_id" | "image_path" | "caption" | "created_at">[]).filter(
    (p) => p.created_at.slice(0, 10) >= start && p.created_at.slice(0, 10) <= addDays(end, 1),
  );
  // Own recipes in the Winter Arc; Baddy's recipes do not count for the chef award.
  const ownRecipes = ((recipeRows ?? []) as { user_id: string; created_at: string; by_coach?: boolean | null }[]).filter(
    (r) => !r.by_coach && r.created_at.slice(0, 10) >= start && r.created_at.slice(0, 10) <= addDays(end, 1),
  );
  const steps = (stepRows ?? []) as { user_id: string; log_date: string; steps: number }[];
  const stepsOf = (id: string) => sumSteps(steps.filter((r) => r.user_id === id), start, end);
  const result = computeWrapped({
    members: squad.map((m) => ({ id: m.user_id, display_name: m.profile.display_name, avatar_path: m.profile.avatar_path })),
    checkins: (checkinRows ?? []) as Pick<DailyCheckin, "user_id" | "checkin_date" | "activities">[],
    posts,
    recipes: (recipeRows ?? []) as Pick<Recipe, "user_id">[],
    compliments: [],
    challenge: arc,
    today: status === "final" ? addDays(end, 1) : today,
  });
  const crowns = crownCounts((awardRows ?? []) as { user_ids: string[] }[]);
  const wheel = wheelSummary((spinRows ?? []) as Parameters<typeof wheelSummary>[0]);

  // Memories: up to six photos, spread over the whole challenge rather than only the last week.
  const sorted = [...posts].sort((a, b) => (a.created_at < b.created_at ? -1 : 1));
  const step = Math.max(1, Math.floor(sorted.length / 6));
  const autoMemories = sorted.filter((_, i) => i % step === 0).slice(0, 6);
  // Hand-picked photos that fit each scene; the automatic choice fills any gap.
  const { memories: picks, backdrops: backdropPosts } = applyPicks(sorted, {
    memories: autoMemories,
    backdrops: pickBackdrops(sorted, new Set(autoMemories.map((p) => p.id))),
  });
  const [photoUrls, avatarUrls] = await Promise.all([
    signedUrlMap("wall", [...new Set([...picks, ...Object.values(backdropPosts)].map((p) => p!.image_path))]),
    signedUrlMap("avatars", squad.map((m) => m.profile.avatar_path).filter((p): p is string => Boolean(p))),
  ]);

  const film: FilmData = {
    challengeName: arc.name,
    days: result.group.challengeLength,
    startDate: start,
    endDate: end,
    members: result.personal.map((p) => ({
      id: p.member.id,
      name: firstName(p.member.display_name),
      avatarUrl: p.member.avatar_path ? avatarUrls.get(p.member.avatar_path) ?? null : null,
      days: p.totalDays,
      longestStreak: p.longestStreak,
      topActivity: p.topActivity ? { emoji: p.topActivity.emoji, label: p.topActivity.label } : null,
      crowns: crowns.get(p.member.id) ?? 0,
      steps: stepsOf(p.member.id),
      recipes: ownRecipes.filter((r) => r.user_id === p.member.id).length,
      photos: p.photosShared,
    })),
    checkinDays: result.group.totalCheckinDays,
    activeDays: result.group.activeChallengeDays,
    fullSquadDays: result.group.fullSquadDays,
    longestStreak: result.group.longestStreakInGroup,
    steps: sumSteps(steps, start, end),
    recipes: result.group.totalRecipes,
    photos: result.group.totalPhotos,
    compliments: typeof complimentCount === "number" ? complimentCount : 0,
    prizes: [...wheel.values()].reduce((n, w) => n + w.prizes.length, 0),
    crownWeeks: (awardRows ?? []).length,
    backdrops: Object.fromEntries(
      BACKDROP_SCENES.flatMap((scene) => {
        const url = backdropPosts[scene] ? photoUrls.get(backdropPosts[scene].image_path) : undefined;
        return url ? [[scene, url]] : [];
      }),
    ),
    memories: picks.flatMap((p) => {
      const url = photoUrls.get(p.image_path);
      return url ? [{ id: p.id, url, caption: p.caption }] : [];
    }),
  };

  return <WrappedFilm film={film} final={status === "final"} />;
}

export default function FilmPage({ searchParams }: PageProps<"/wrapped/film">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
