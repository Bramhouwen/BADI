import { Suspense } from "react";
import { getSquad, requireContext } from "@/lib/data";
import { signedUrlMap } from "@/lib/storage";
import { isValidDateKey, todayKey } from "@/lib/dates";
import { Page } from "@/components/ui/page";
import { HeroSkeleton } from "@/components/ui/skeleton";
import { PhotoHero } from "@/components/ui/photo-hero";
import { PlanForm } from "@/components/agenda/plan-form";

export const metadata = { title: "Beweging plannen" };

async function Content({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const ctx = await requireContext();
  const today = todayKey(new Date(), ctx.challenge.timezone);
  const day = typeof sp.dag === "string" && isValidDateKey(sp.dag) && sp.dag >= today ? sp.dag : today;
  const squad = (await getSquad(ctx.challenge.id)).filter((m) => m.user_id !== ctx.userId);
  const avatars = await signedUrlMap("avatars", squad.map((m) => m.profile.avatar_path).filter((p): p is string => Boolean(p)));

  return (
    <Page className="space-y-6">
      <PhotoHero src="/photos/leven/plannen.jpg" position="50% 62%" back={`/fitness/agenda?dag=${day}`} eyebrow="Agenda" title="Plan je beweging" height={320} />
      <PlanForm
        defaultDate={day}
        members={squad.map((m) => ({ id: m.user_id, name: m.profile.display_name, avatar: m.profile.avatar_path ? avatars.get(m.profile.avatar_path) ?? null : null }))}
      />
    </Page>
  );
}

export default function PlanPage({ searchParams }: PageProps<"/fitness/plannen">) {
  return (
    <Suspense fallback={<HeroSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
