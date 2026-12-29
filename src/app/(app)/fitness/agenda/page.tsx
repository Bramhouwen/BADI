import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { CalendarPlus, Plus } from "lucide-react";
import { getSquad, requireContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { signedUrlMap } from "@/lib/storage";
import { formatDateNl, isValidDateKey, todayKey, weekdayShortNl } from "@/lib/dates";
import { planPhoto, planTitle, shortTime, sortPlans, weekDays, type ActivityPlan, type PlanParticipant } from "@/lib/agenda";
import { cn, firstName } from "@/lib/utils";
import { HeroButton, PhotoHero } from "@/components/ui/photo-hero";
import { ChipTabs, Page } from "@/components/ui/page";
import { HeroSkeleton } from "@/components/ui/skeleton";
import { SectionTitle } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { DeletePlanButton, JoinButton } from "@/components/agenda/plan-actions";

export const metadata = { title: "Agenda" };

type Person = { id: string; name: string; avatar: string | null };

function People({ people, me, dark }: { people: Person[]; me: string; dark?: boolean }) {
  const names = people.map((p) => (p.id === me ? "jij" : firstName(p.name)));
  const label = names.length <= 1 ? names[0] ?? "" : `${names.slice(0, -1).join(", ")} en ${names[names.length - 1]}`;
  return (
    <span className={cn("flex min-w-0 items-center gap-1.5 text-[12px]", dark ? "text-paper/85" : "text-muted")}>
      <span className="flex shrink-0">
        {people.slice(0, 4).map((p, i) => (
          <Avatar key={p.id} name={p.name} src={p.avatar} size="xs" className={cn("h-5 w-5 text-[12px] ring-[1.5px]", dark ? "ring-ink" : "ring-white", i > 0 && "-ml-1.5")} />
        ))}
      </span>
      <span className="truncate">{label.charAt(0).toUpperCase() + label.slice(1)}</span>
    </span>
  );
}

async function Content({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const ctx = await requireContext();
  const supabase = await createClient();
  const today = todayKey(new Date(), ctx.challenge.timezone);
  const day = typeof sp.dag === "string" && isValidDateKey(sp.dag) ? sp.dag : today;
  const onlyMe = sp.wie === "ik";
  const days = weekDays(day);

  const [squad, { data: planRows }] = await Promise.all([
    getSquad(ctx.challenge.id),
    supabase.from("activity_plans").select("*").eq("challenge_id", ctx.challenge.id).gte("plan_date", days[0]).lte("plan_date", days[6]),
  ]);
  // The database only returns your own and the squad's shared plans; the filter keeps the demo honest too.
  const visible = ((planRows ?? []) as ActivityPlan[]).filter((p) => p.user_id === ctx.userId || p.shared);
  const ids = visible.map((p) => p.id);
  const { data: partRows } = ids.length > 0 ? await supabase.from("activity_plan_participants").select("plan_id, user_id").in("plan_id", ids) : { data: [] };
  const participants = (partRows ?? []) as PlanParticipant[];
  const avatars = await signedUrlMap("avatars", squad.map((m) => m.profile.avatar_path).filter((p): p is string => Boolean(p)));
  const person = (id: string): Person => {
    const m = squad.find((x) => x.user_id === id);
    return { id, name: m?.profile.display_name ?? "Iemand", avatar: m?.profile.avatar_path ? avatars.get(m.profile.avatar_path) ?? null : null };
  };

  const plans = sortPlans(visible).map((p) => {
    const joiners = participants.filter((x) => x.plan_id === p.id).map((x) => x.user_id);
    return { ...p, joiners, mine: p.user_id === ctx.userId, joined: joiners.includes(ctx.userId) };
  });
  const relevant = onlyMe ? plans.filter((p) => p.mine || p.joined) : plans;
  const ofDay = relevant.filter((p) => p.plan_date === day);
  const upcoming = relevant.filter((p) => p.plan_date > day && p.shared && (p.joiners.length > 0 || !p.mine)).slice(0, 3);
  const href = (d: string, wie = onlyMe ? "ik" : "squad") => `/fitness/agenda?dag=${d}${wie === "ik" ? "&wie=ik" : ""}`;

  return (
    <Page className="space-y-5">
      <PhotoHero
        src="/photos/leven/agenda.jpg"
        position="50% 88%"
        height={300}
        title="Agenda"
        subtitle={`${formatDateNl(days[0], { day: "numeric", month: "short" })} t/m ${formatDateNl(days[6], { day: "numeric", month: "short" })}`}
        actions={
          <HeroButton href={`/fitness/plannen?dag=${day}`} label="Beweging plannen">
            <Plus className="h-5 w-5" strokeWidth={1.6} />
          </HeroButton>
        }
      />
      <div>
        <ChipTabs value="agenda" label="Beweging" options={[{ key: "ontdek", label: "Ontdek" }, { key: "agenda", label: "Agenda" }]} hrefFor={(v) => (v === "ontdek" ? "/fitness" : "/fitness/agenda")} />
      </div>

      <nav aria-label="Dagen van de week">
        <ol className="grid grid-cols-7 gap-1 text-center">
          {days.map((d) => {
            const count = relevant.filter((p) => p.plan_date === d).length;
            const active = d === day;
            return (
              <li key={d}>
                <Link
                  href={href(d)}
                  aria-current={active ? "date" : undefined}
                  className={cn("flex flex-col items-center gap-1 rounded-[18px] py-2 transition", active ? "bg-ink text-paper" : "hover:bg-blush/60")}
                >
                  <span className={cn("text-[12px]", active ? "text-paper/80" : d === today ? "font-semibold text-ink" : "text-muted")}>{weekdayShortNl(d)}</span>
                  <span className={cn("text-[16px] tabular-nums", active ? "text-paper" : "text-ink")}>{Number(d.slice(-2))}</span>
                  <span className="flex h-[5px] gap-0.5" aria-label={count > 0 ? `${count} gepland` : undefined}>
                    {Array.from({ length: Math.min(count, 3) }).map((_, i) => (
                      <span key={i} className={cn("h-[5px] w-[5px] rounded-full", active ? "bg-paper" : "bg-warm")} />
                    ))}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </nav>

      <section>
        <SectionTitle
          action={
            <div className="soft flex rounded-full p-0.5 text-[12px]" role="tablist" aria-label="Wie">
              <Link href={href(day, "ik")} role="tab" aria-selected={onlyMe} className={cn("rounded-full px-3 py-1.5 font-medium", onlyMe ? "bg-white text-ink shadow-sm" : "text-ink/70")}>
                Alleen ik
              </Link>
              <Link href={href(day, "squad")} role="tab" aria-selected={!onlyMe} className={cn("rounded-full px-3 py-1.5 font-medium", !onlyMe ? "bg-white text-ink shadow-sm" : "text-ink/70")}>
                Hele squad
              </Link>
            </div>
          }
        >
          {day === today ? "Vandaag" : formatDateNl(day, { weekday: "long", day: "numeric", month: "long" })}
        </SectionTitle>

        {ofDay.length === 0 ? (
          <Link href={`/fitness/plannen?dag=${day}`} className="glass flex items-center gap-3 rounded-[22px] p-4">
            <span className="soft flex h-11 w-11 items-center justify-center rounded-full">
              <CalendarPlus className="h-5 w-5" strokeWidth={1.5} aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14.5px] font-medium text-text">Nog niets gepland</span>
              <span className="block text-[12.5px] text-muted">Plan een wandeling, training of baantjes, alleen of samen.</span>
            </span>
          </Link>
        ) : (
          <ul className="space-y-2.5">
            {ofDay.map((p) => {
              const together = p.joiners.length > 0;
              const photo = planPhoto(p.activity_type);
              const people = [p.user_id, ...p.joiners].map(person);
              const time = shortTime(p.start_time);
              return (
                <li key={p.id} className={cn("flex items-center gap-3 rounded-[22px] p-2.5 pr-3", together ? "bg-ink text-paper" : "glass")}>
                  <span className="relative h-[60px] w-[60px] shrink-0 overflow-hidden rounded-[16px] bg-blush">
                    <Image src={photo.src} alt="" fill sizes="60px" className="object-cover" style={{ objectPosition: photo.position }} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn("block text-[12px]", together ? "text-paper/80" : "text-muted")}>
                      {[time, `${p.duration_minutes} min`, together ? "samen" : null, !p.shared ? "alleen voor jou" : null].filter(Boolean).join(" · ")}
                    </span>
                    <span className="block truncate text-[15px] font-medium">{planTitle(p)}</span>
                    <People people={people} me={ctx.userId} dark={together} />
                  </span>
                  {p.mine ? <DeletePlanButton planId={p.id} /> : p.plan_date >= today ? <JoinButton planId={p.id} joined={p.joined} dark={together} /> : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {upcoming.length > 0 ? (
        <section>
          <SectionTitle>Later deze week</SectionTitle>
          <ul className="space-y-2">
            {upcoming.map((p) => (
              <li key={p.id} className="flex items-center gap-3 rounded-[22px] bg-blush px-4 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-medium text-ink">
                    {formatDateNl(p.plan_date, { weekday: "long" })}
                    {shortTime(p.start_time) ? ` ${shortTime(p.start_time)}` : ""} · {planTitle(p)}
                  </span>
                  <span className="block text-[12px] text-ink-2">
                    {firstName(person(p.user_id).name)}
                    {p.joiners.length > 0 ? ` en ${p.joiners.length} ${p.joiners.length === 1 ? "ander" : "anderen"}` : ""}
                  </span>
                </span>
                {p.mine ? null : <JoinButton planId={p.id} joined={p.joined} />}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </Page>
  );
}

export default function AgendaPage({ searchParams }: PageProps<"/fitness/agenda">) {
  return (
    <Suspense fallback={<HeroSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
