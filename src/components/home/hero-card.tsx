import Link from "next/link";
import { DAILY_HABITS } from "@/lib/checkin-plan";
import { cn } from "@/lib/utils";

interface Props {
  checkedIn: boolean;
  activities: number;
  canEdit: boolean;
  streak: number;
  waterMl: number;
  /** Trainings done this week. */
  trainings: number;
}

/** Your day at a glance: today's points and the way to the check-in. */
export function HeroCard({ checkedIn, activities, canEdit, streak, waterMl, trainings }: Props) {
  const total = DAILY_HABITS.length;
  return (
    <section className="rounded-[28px] bg-paper p-5 shadow-[0_22px_40px_-26px_rgba(68,58,53,0.65)]" aria-label="Check-in van vandaag">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="whitespace-nowrap font-display text-[clamp(23px,6.9vw,27px)] leading-[1.1] text-ink">Today I showed up</h2>
          <p className="mt-1 text-[13px] text-muted">
            {activities} van {total} punten · streak {streak} {streak === 1 ? "dag" : "dagen"}
          </p>
        </div>
        <p className="shrink-0 whitespace-nowrap font-display text-[36px] leading-none text-ink" aria-hidden>
          {activities}
          <span className="text-[21px] text-muted">/{total}</span>
        </p>
      </div>
      <div className="mt-4 flex gap-1.5" aria-hidden>
        {Array.from({ length: total }).map((_, i) => (
          <span key={i} className={cn("h-1.5 flex-1 rounded-full", i < activities ? "bg-ink" : "bg-blush")} />
        ))}
      </div>
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#e4ddcc] pt-4">
        <p className="flex min-w-0 flex-wrap gap-x-4 text-[13px] text-ink">
          <Link href="/water">Water {(waterMl / 1000).toLocaleString("nl-NL", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} l</Link>
          <Link href="/fitness">Training {trainings}x</Link>
        </p>
        {!checkedIn || canEdit ? (
          <Link href="/checkin" className="espresso flex h-10 shrink-0 items-center rounded-full px-5 text-[13.5px] font-medium shadow-none">
            {checkedIn ? "Aanpassen" : "Inchecken"}
          </Link>
        ) : null}
      </div>
    </section>
  );
}
