import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { requireContext } from "@/lib/data";
import Image from "next/image";
import { MOVE_TILES, activityMeta, muscleLabel, targetLabel, templateSummary } from "@/lib/fitness";
import { loadTemplate } from "@/lib/fitness/data";
import { coverFor } from "@/lib/exercise-video";
import { Page } from "@/components/ui/page";
import { HeroSkeleton } from "@/components/ui/skeleton";
import { SectionTitle } from "@/components/ui/card";
import { ExerciseVideo } from "@/components/fitness/exercise-video";
import { StartChoice } from "@/components/fitness/session-actions";
import { startFromTemplate } from "@/app/actions/fitness";
import { WorkoutExercises } from "./workout-exercises";

export const metadata = { title: "Workout" };

function Fact({ value, label }: { value: string; label: string }) {
  return (
    <div className="glass flex-1 rounded-[18px] px-3.5 py-3">
      <p className="text-[12px] text-muted">{label}</p>
      <p className="mt-0.5 text-[16px] font-medium tabular-nums text-ink">{value}</p>
    </div>
  );
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await requireContext();
  const found = await loadTemplate(ctx, id);
  if (!found) notFound();
  const { plan, template } = found;
  const cover = coverFor(template.exercises.map((e) => e.name));
  const sum = templateSummary(template.exercises);
  const meta = activityMeta(template.activity_type);
  const strength = template.activity_type === "strength";
  const tile = MOVE_TILES.find((t) => t.key === template.activity_type) ?? null;

  return (
    <Page className="space-y-5">
      <section data-hero className="relative z-[35] -mx-5 -mt-0.5 overflow-hidden rounded-b-[44px] bg-ink" aria-label={template.name}>
        {cover ? (
          <ExerciseVideo media={cover} label={`Uitvoering van ${cover.name}`} className="h-[calc(var(--sat)+480px)] w-full" />
        ) : (
          <div className="relative h-[calc(var(--sat)+480px)] w-full">
            <Image src={tile?.photo ?? "/photos/leven/beweging/kracht.jpg"} alt="" fill priority sizes="(max-width: 512px) 100vw, 512px" className="object-cover" style={{ objectPosition: tile?.position }} />
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 hero-shade" />
        <div className="absolute inset-x-5 flex items-center justify-between" style={{ top: "calc(var(--sat) + 14px)" }}>
          <Link href="/fitness/plans" className="frost flex h-11 w-11 items-center justify-center rounded-full text-paper" aria-label="Terug">
            <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={1.6} />
          </Link>
          <Link href={`/fitness/plans/${plan.id}`} className="frost flex h-11 items-center gap-1.5 rounded-full px-4 text-paper">
            <Pencil className="h-3.5 w-3.5" strokeWidth={1.7} />
            <span className="text-[12.5px] font-medium">Bewerken</span>
          </Link>
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 px-5 pb-7">
          <p className="text-[12.5px] tracking-[0.04em] text-paper/90">{plan.name}</p>
          <h1 className="mt-1 font-display text-[44px] leading-[1.02] text-paper">{template.name}</h1>
          {cover ? <p className="mt-1 text-[12px] text-paper/75">In beeld: {cover.name}</p> : null}
        </div>
      </section>

      {strength ? (
        <div className="flex gap-2">
          <Fact value={sum.minutes > 0 ? `± ${sum.minutes} min` : "–"} label="Duur" />
          <Fact value={String(sum.exercises)} label={sum.exercises === 1 ? "Oefening" : "Oefeningen"} />
          <Fact value={String(sum.sets)} label="Sets" />
        </div>
      ) : (
        <p className="text-[13px] text-muted">{meta.label}</p>
      )}


      {strength ? (
        <section>
          <SectionTitle>Oefeningen</SectionTitle>
          {template.exercises.length > 0 ? (
            <WorkoutExercises items={template.exercises.map((e) => ({ id: e.id, name: e.name, muscle: muscleLabel(e.muscle_group), target: targetLabel(e) }))} />
          ) : (
            <p className="text-[13px] text-muted">
              Nog geen oefeningen.{" "}
              <Link href={`/fitness/plans/${plan.id}`} className="font-medium text-ink underline underline-offset-2">
                Voeg ze toe in het schema
              </Link>
              .
            </p>
          )}
        </section>
      ) : null}

      <div className="sticky z-20 rounded-full" style={{ bottom: "calc(var(--nav-h) + var(--sab) + 24px)" }}>
        <StartChoice size="lg" start={startFromTemplate.bind(null, template.id, false)} after={startFromTemplate.bind(null, template.id, true)} />
      </div>
    </Page>
  );
}

export default function WorkoutTemplatePage({ params }: PageProps<"/fitness/workouts/[id]">) {
  return (
    <Suspense fallback={<HeroSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}
