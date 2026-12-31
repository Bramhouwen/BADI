import { Suspense } from "react";
import { INTERIM_WRAPPED_OPEN } from "@/lib/wrapped";
import Link from "next/link";
import { ArrowRight, CalendarDays, ChefHat, Droplet, Dumbbell } from "lucide-react";
import { getSquad, requireContext, rotateMembers } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { signedUrlMap } from "@/lib/storage";
import {
  challengeDay,
  challengePhase,
  daysUntilFinale,
  daysUntilStart,
  addDays,
  greeting,
  hourInTz,
  isEditableDate,
  todayKey,
  wrappedStatus,
} from "@/lib/dates";
import { computeStreakStats } from "@/lib/streaks";
import { currentSuperBadi } from "@/lib/super-badi-server";
import { loadBonusItems } from "@/lib/bonus";
import { firstName } from "@/lib/utils";
import { Page } from "@/components/ui/page";
import { PhotoHero } from "@/components/ui/photo-hero";
import { Card, SectionTitle } from "@/components/ui/card";
import { HeroSkeleton } from "@/components/ui/skeleton";
import { HeroCard } from "@/components/home/hero-card";
import { WEEKLY_TARGETS, dailyScore, weekScore, weekStartOf, WEEKLY_STEPS_GOAL, WEEKLY_STEP_POINTS, stepPoints, stepsByDay } from "@/lib/checkin-plan";
import { BADDY_PHOTO } from "@/components/coach/baddy-ask";
import { Avatar } from "@/components/ui/avatar";
import { StepsSlide, TodayCarousel, TrainingSlide, WaterSlide, WeekSlide } from "@/components/home/today-slides";
import { trainingWeeks } from "@/lib/dashboard";
import { activityMeta } from "@/lib/fitness";
import { formatDateNl } from "@/lib/dates";
import { loadSessions } from "@/lib/fitness/data";
import { SquadPreview } from "@/components/home/squad-preview";
import { InspirationPreview } from "@/components/home/inspiration-preview";
import { RealtimeRefresher } from "@/components/app/realtime-refresher";
import { WelcomeToast } from "@/components/home/welcome-toast";
import { WelcomeSplash } from "@/components/sprite/welcome-splash";
import { SPRITE_SHEETS, SPRITES_LIVE, spriteKey } from "@/lib/sprites";
import { memberSprite, releasedSprites } from "@/lib/sprites-server";
import { ANNOUNCEMENT, ANNOUNCEMENT_PREVIEW, OWN_SPRITE_PREVIEW, ownSpriteIntro } from "@/lib/announcement";
import { announcementSent } from "@/lib/announcement-server";
import { filmSent } from "@/lib/wrapped-film-server";
import { FILM_PATH } from "@/lib/wrapped-film";
import { FilmCard } from "@/components/home/film-card";
import type { SplashItem } from "@/components/sprite/welcome-splash";
import { BuddyCard } from "@/components/sprite/buddy-card";
import { buddyBrief } from "@/lib/welcome";
import { WATER_GOAL_ML, WINTER_ARC } from "@/lib/constants";
import type { WaterEntry } from "@/lib/types";
import type { DailyCheckin, Recipe, WallPost } from "@/lib/types";

async function Content({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const ctx = await requireContext();
  const supabase = await createClient();
  const now = new Date();
  const today = todayKey(now, ctx.challenge.timezone);
  const phase = challengePhase(ctx.challenge, now);
  const day = challengeDay(ctx.challenge, now);

  const weekStart = weekStartOf(today);
  const [squad, { data: checkinRows }, { data: postRows }, { data: recipeRows }, { data: waterRows }, workouts, { data: jokerRow }, { data: weekJokerRows }, { data: weekStepRows }, bonusItems] = await Promise.all([
    getSquad(ctx.challenge.id),
    supabase.from("daily_checkins").select("user_id, checkin_date, activities, note, created_at").eq("challenge_id", ctx.challenge.id),
    supabase.from("wall_posts").select("id, user_id, image_path, caption, created_at").eq("challenge_id", ctx.challenge.id).order("created_at", { ascending: false }).limit(2),
    supabase.from("recipes").select("id, user_id, image_path, title, created_at").eq("challenge_id", ctx.challenge.id).order("created_at", { ascending: false }).limit(2),
    supabase.from("water_entries").select("amount_ml").eq("user_id", ctx.userId).eq("log_date", today),
    loadSessions(ctx, { status: "completed", limit: 60 }),
    supabase.from("alcohol_exceptions").select("id").eq("user_id", ctx.userId).eq("exception_date", today).maybeSingle(),
    supabase.from("alcohol_exceptions").select("user_id, exception_date").eq("challenge_id", ctx.challenge.id).gte("exception_date", weekStart),
    supabase.from("step_logs").select("user_id, log_date, steps").eq("challenge_id", ctx.challenge.id).gte("log_date", weekStart),
    loadBonusItems(ctx.challenge.id, weekStart, ctx.challenge.timezone),
  ]);
  const weekSteps = (weekStepRows ?? []) as { user_id: string; log_date: string; steps: number }[];
  const weekJokers = (weekJokerRows ?? []) as { user_id: string; exception_date: string }[];
  const lastWorkout = workouts[0] ?? null;
  const waterTotal = ((waterRows ?? []) as Pick<WaterEntry, "amount_ml">[]).reduce((s, r) => s + r.amount_ml, 0);

  const checkins = (checkinRows ?? []) as Pick<DailyCheckin, "user_id" | "checkin_date" | "activities" | "note" | "created_at">[];
  const mine = checkins.filter((c) => c.user_id === ctx.userId);
  const myStats = computeStreakStats(
    mine.map((c) => c.checkin_date),
    today,
  );
  const todayCheckin = mine.find((c) => c.checkin_date === today) ?? null;

  const members = rotateMembers(squad, day).map((m) => {
    const theirs = checkins.filter((c) => c.user_id === m.user_id);
    const stats = computeStreakStats(
      theirs.map((c) => c.checkin_date),
      today,
    );
    const week = weekScore(
      weekStart,
      theirs.filter((c) => c.checkin_date >= weekStart),
      weekJokers.filter((j) => j.user_id === m.user_id).map((j) => j.exception_date),
      weekSteps.filter((s) => s.user_id === m.user_id),
      bonusItems.filter((b) => b.user_id === m.user_id),
    );
    return { ...m, stats, week, isMe: m.user_id === ctx.userId };
  });

  const posts = (postRows ?? []) as Pick<WallPost, "id" | "user_id" | "image_path" | "caption" | "created_at">[];
  const recipes = (recipeRows ?? []) as Pick<Recipe, "id" | "user_id" | "image_path" | "title" | "created_at">[];
  const [wallUrls, recipeUrls, avatarUrls] = await Promise.all([
    signedUrlMap("wall", posts.map((p) => p.image_path)),
    signedUrlMap("recipes", recipes.map((r) => r.image_path).filter((p): p is string => Boolean(p))),
    signedUrlMap("avatars", squad.map((m) => m.profile.avatar_path).filter((p): p is string => Boolean(p))),
  ]);
  const nameOf = (id: string) => firstName(squad.find((m) => m.user_id === id)?.profile.display_name ?? "Iemand");
  const inspiration = [
    ...posts.map((p) => ({ kind: "post" as const, id: p.id, href: `/wall/${p.id}`, src: wallUrls.get(p.image_path) ?? null, title: p.caption || "Nieuw op de Wall", author: nameOf(p.user_id), created_at: p.created_at })),
    ...recipes.map((r) => ({ kind: "recipe" as const, id: r.id, href: `/kitchen/${r.id}`, src: r.image_path ? recipeUrls.get(r.image_path) ?? null : null, title: r.title, author: nameOf(r.user_id), created_at: r.created_at })),
  ]
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
    .slice(0, 2);

  // Wrapped looks back on the Winter Arc; its card on home stays through January.
  const wrapped = wrappedStatus({ ...ctx.challenge, ...WINTER_ARC }, now);
  // The squad film: on home from the moment the admin sent it, through January.
  const showFilm = wrapped !== "not_yet" && today <= "2027-01-31" && (await filmSent(supabase, ctx.challenge.id));
  const finale = daysUntilFinale(ctx.challenge, now);
  const canEditToday = isEditableDate(ctx.challenge, today, now);
  // Super Badi: the winner of last week, all week long.
  const crowned = await currentSuperBadi(ctx);
  const myWeek = members.find((m) => m.isMe)?.week ?? { fraction: 0, earned: 0, bonus: 0, total: 48 };
  const mySteps = Object.values(stepsByDay(weekStart, weekSteps.filter((s) => s.user_id === ctx.userId), mine.filter((c) => c.checkin_date >= weekStart))).reduce((a, b) => a + b, 0);
  const thisTrainingWeek = trainingWeeks(workouts, today, 1)[0];

  // An announcement first (the admin can preview it with ?aankondiging=1), then your own character's daily hello.
  const announceSheet = SPRITE_SHEETS[ANNOUNCEMENT.sprite];
  const previewAnnouncement = ctx.membership.role === "admin" && sp[ANNOUNCEMENT_PREVIEW] === "1";
  // With the characters switched off only the admin's explicit preview still shows it.
  const showAnnouncement = Boolean(announceSheet) && (previewAnnouncement || (SPRITES_LIVE && (await announcementSent(supabase, ctx.challenge.id))));

  // Your own character says hello once a day, with a line about your day.
  const mySprite = await memberSprite(ctx.challenge.id, ctx.profile.display_name);
  // Your own character, released by the admin: it introduces itself once.
  const myKey = spriteKey(ctx.profile.display_name);
  const ownReleased = Boolean(mySprite) && (await releasedSprites(ctx.challenge.id)).has(myKey);
  // The admin can look at anyone's introduction first: /?poppetje=irene.
  const previewKey = ctx.membership.role === "admin" && typeof sp[OWN_SPRITE_PREVIEW] === "string" ? (sp[OWN_SPRITE_PREVIEW] as string).toLowerCase() : null;
  const previewSheet = previewKey ? SPRITE_SHEETS[previewKey] ?? null : null;
  // Your character's card: news, wins and the squad, never a to-do.
  const brief = mySprite && phase === "during" ? await loadBrief() : null;
  async function loadBrief() {
    const [{ data: toMe }, { data: reads }, { count: complimentsUnread }] = await Promise.all([
      supabase.from("squad_messages").select("user_id, created_at, is_coach").eq("challenge_id", ctx.challenge.id).eq("recipient_id", ctx.userId).order("created_at", { ascending: false }).limit(50),
      supabase.from("direct_reads").select("peer_id, last_read_at").eq("user_id", ctx.userId),
      supabase.from("compliments").select("id", { count: "exact", head: true }).eq("receiver_id", ctx.userId).is("read_at", null),
    ]);
    const readAt = new Map(((reads ?? []) as { peer_id: string; last_read_at: string }[]).map((r) => [r.peer_id, r.last_read_at]));
    const unreadIds = [
      ...new Set(
        ((toMe ?? []) as { user_id: string; created_at: string; is_coach: boolean | null }[])
          .filter((m) => !m.is_coach && m.user_id !== ctx.userId && (!readAt.has(m.user_id) || m.created_at > readAt.get(m.user_id)!))
          .map((m) => m.user_id),
      ),
    ];
    const yesterdayKey = addDays(today, -1);
    const yesterday = mine.find((c) => c.checkin_date === yesterdayKey);
    const recent = (iso: string) => todayKey(new Date(iso), ctx.challenge.timezone) >= yesterdayKey;
    const newest = [
      ...posts.filter((p) => p.user_id !== ctx.userId && recent(p.created_at)).map((p) => ({ at: p.created_at, name: nameOf(p.user_id), kind: "post" as const, href: `/wall/${p.id}` })),
      ...recipes.filter((r) => r.user_id !== ctx.userId && recent(r.created_at)).map((r) => ({ at: r.created_at, name: nameOf(r.user_id), kind: "recipe" as const, href: `/kitchen/${r.id}` })),
    ].sort((a, b) => (a.at < b.at ? 1 : -1))[0];
    const others = squad.filter((m) => m.user_id !== ctx.userId);
    const completeYesterday = others
      .filter((m) => {
        const c = checkins.find((x) => x.user_id === m.user_id && x.checkin_date === yesterdayKey);
        const joker = weekJokers.some((j) => j.user_id === m.user_id && j.exception_date === yesterdayKey);
        return c ? dailyScore(c.activities, joker).complete : false;
      })
      .map((m) => firstName(m.profile.display_name));
    const squadWeekSteps = squad.reduce(
      (sum, m) =>
        sum +
        Object.values(
          stepsByDay(
            weekStart,
            weekSteps.filter((s) => s.user_id === m.user_id),
            checkins.filter((c) => c.user_id === m.user_id && c.checkin_date >= weekStart),
          ),
        ).reduce((a, b) => a + b, 0),
      0,
    );
    return buddyBrief({
      userId: ctx.userId,
      date: today,
      hour: hourInTz(now, ctx.challenge.timezone),
      weekday: (new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7,
      yesterdayComplete: yesterday ? dailyScore(yesterday.activities).complete : false,
      streak: myStats.current,
      weekSteps: mySteps,
      stepsGoal: WEEKLY_STEPS_GOAL,
      lastWorkoutDate: lastWorkout?.workout_date ?? null,
      superBadi: crowned.has(ctx.userId),
      unreadFrom: unreadIds.map((id) => ({ id, name: nameOf(id) })),
      complimentsUnread: complimentsUnread ?? 0,
      squadNew: newest ? { name: newest.name, kind: newest.kind, href: newest.href } : null,
      squadCompleteYesterday: completeYesterday,
      squadWeekSteps,
      finaleIn: finale,
    });
  }

  // Before the start and after the finale the day card makes way for this one.
  const phaseCard =
    phase === "before" ? (
        <Card variant="dark" className="rounded-[24px] p-5">
          <p className="text-[12.5px] text-muted">Binnenkort</p>
          <p className="mt-2 font-display text-[28px] leading-tight">De challenge start over {daysUntilStart(ctx.challenge, now)} dagen.</p>
          <p className="mt-1 text-[13px] text-muted">Nodig je squad vast uit en bekijk de zeven principes.</p>
        </Card>
    ) : (
        <Card variant="dark" className="flex items-center justify-between gap-3 rounded-[24px] p-5">
          <div>
            <p className="font-display text-[26px] leading-tight">{ctx.challenge.name} is afgerond.</p>
            <p className="mt-1 text-[13px] text-muted">Bekijk samen de Wrapped.</p>
          </div>
          <Link href="/wrapped" className="on-tile flex h-11 shrink-0 items-center rounded-full bg-paper px-4 text-[13px] font-medium">
            Wrapped
          </Link>
        </Card>
    );

  return (
    <Page className="space-y-6">
      <WelcomeToast />
      {(() => {
        const items: SplashItem[] = [];
        const ownIntro = (name: string, sheet: NonNullable<typeof mySprite>, force: boolean): SplashItem => {
          const intro = ownSpriteIntro(name);
          return {
            storageKey: "badi:own-sprite",
            value: `${ctx.userId}:${spriteKey(name)}`,
            force,
            sheet,
            message: { greeting: intro.greeting, line: intro.line, anim: "cheer", action: null },
            announcement: { label: intro.label, title: intro.title, intro: intro.intro, features: intro.features, cta: intro.cta },
          };
        };
        if (previewSheet && previewKey) items.push(ownIntro(previewKey.charAt(0).toUpperCase() + previewKey.slice(1), previewSheet, true));
        if (ownReleased && mySprite) items.push(ownIntro(firstName(ctx.profile.display_name), mySprite, false));
        if (showAnnouncement && announceSheet) {
          items.push({
            storageKey: "badi:announce",
            value: ANNOUNCEMENT.id,
            force: previewAnnouncement,
            sheet: announceSheet,
            message: { greeting: ANNOUNCEMENT.greeting, line: ANNOUNCEMENT.line, anim: "cheer", action: null },
            announcement: { label: ANNOUNCEMENT.label, title: ANNOUNCEMENT.title, intro: ANNOUNCEMENT.intro, features: ANNOUNCEMENT.features, cta: ANNOUNCEMENT.cta },
          });
        }
        return items.length ? <WelcomeSplash items={items} /> : null;
      })()}
      <RealtimeRefresher channel={`home:${ctx.challenge.id}`} tables={["daily_checkins", "wall_posts", "recipes"]} />

      <PhotoHero
        src="/photos/leven/ochtend.jpg"
        position="45% 60%"
        height={420}
        align="center"
        center={<span className="first-letter:uppercase inline-block">{formatDateNl(today, { weekday: "long", day: "numeric", month: "long" })}</span>}
        title={`${greeting(now, ctx.challenge.timezone).replace("!", "")}, ${firstName(ctx.profile.display_name)}`}
        subtitle={
          <>
            {phase === "during" ? <p>{finale === 0 ? `Dag ${day}, de finale` : `Dag ${day} · nog ${finale} tot de finale`}</p> : null}
            <Link href="/coach" className="frost mt-5 flex h-[58px] items-center gap-3 rounded-full py-1.5 pl-1.5 pr-1.5 text-left">
              <Avatar name="Baddy" src={BADDY_PHOTO} className="h-[44px] w-[44px] ring-0" />
              <span className="min-w-0 flex-1">
                <span className="block text-[12.5px] leading-tight text-paper/90">Baddy, je coach</span>
                <span className="block truncate text-[14.5px] font-medium leading-snug text-paper">Waar kan ik je mee helpen?</span>
              </span>
              <span className="on-tile flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full bg-paper">
                <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden />
              </span>
            </Link>
          </>
        }
      >
        {phase === "during" ? (
          <HeroCard
            checkedIn={Boolean(todayCheckin)}
            activities={dailyScore(todayCheckin?.activities ?? [], Boolean(jokerRow)).done}
            canEdit={canEditToday}
            streak={myStats.current}
            waterMl={waterTotal}
            trainings={thisTrainingWeek.run + thisTrainingWeek.strength + thisTrainingWeek.other}
          />
        ) : (
          phaseCard
        )}
      </PhotoHero>

      {brief && mySprite ? (
        <BuddyCard
          sheet={mySprite}
          status={!todayCheckin ? "sleep" : dailyScore(todayCheckin.activities, Boolean(jokerRow)).complete ? "done" : "busy"}
          brief={brief}
          dayKey={`${ctx.userId}:${today}`}
        />
      ) : null}

      <section aria-label="Ontdek">
        <SectionTitle>Ontdek</SectionTitle>
        <ul className="grid grid-cols-4 gap-2.5">
          {[
            { href: "/fitness", label: "Beweging", icon: Dumbbell },
            { href: "/fitness/agenda", label: "Agenda", icon: CalendarDays },
            { href: "/water", label: "Water", icon: Droplet },
            { href: "/kitchen", label: "Keuken", icon: ChefHat },
          ].map(({ href, label, icon: Icon }) => (
            <li key={href}>
              <Link href={href} className="glass flex h-[84px] flex-col items-center justify-center gap-2 rounded-[20px] text-[12px] text-ink hover:bg-blush/40">
                <Icon className="h-6 w-6" strokeWidth={1.25} aria-hidden />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {phase === "during" ? (
        <section aria-label="Deze week">
          <SectionTitle>Deze week</SectionTitle>
          <TodayCarousel label="Deze week">
            <WeekSlide fraction={myWeek.fraction} earned={myWeek.earned} bonus={myWeek.bonus} total={myWeek.total} streak={myStats.current} />
            <StepsSlide total={mySteps} goal={WEEKLY_STEPS_GOAL} points={stepPoints(mySteps)} maxPoints={WEEKLY_STEP_POINTS} />
            <WaterSlide total={waterTotal} goal={WATER_GOAL_ML} />
            <TrainingSlide run={thisTrainingWeek.run} strength={thisTrainingWeek.strength} runTarget={WEEKLY_TARGETS.run} strengthTarget={WEEKLY_TARGETS.strength} last={lastWorkout ? `${activityMeta(lastWorkout.activity_type).label}, ${formatDateNl(lastWorkout.workout_date, { weekday: "long", day: "numeric", month: "short" })}` : null} />
          </TodayCarousel>
        </section>
      ) : null}

      {INTERIM_WRAPPED_OPEN && wrapped === "not_yet" && phase === "during" ? (
        <Link href="/wrapped" className="block">
          <Card className="ring-1 ring-gold/50">
            <p className="text-[12px] font-medium tracking-[0.2em] text-muted">TUSSENSTAND</p>
            <p className="mt-1 font-semibold">Bekijk jullie Winter Arc tot nu toe.</p>
          </Card>
        </Link>
      ) : null}

      {showFilm ? <FilmCard href={FILM_PATH} /> : null}

      {wrapped !== "not_yet" && today <= "2027-01-31" ? (
        <Link href="/wrapped" className="block">
          <Card className="ring-1 ring-gold/50">
            <p className="text-[12px] font-medium tracking-[0.2em] text-muted">WINTER ARC WRAPPED</p>
            <p className="mt-1 font-semibold">{wrapped === "preliminary" ? "De finale is hier. Bekijk alvast jullie voorlopige Wrapped." : "Jullie Wrapped staat klaar."}</p>
          </Card>
        </Link>
      ) : null}

      <section>
        <SectionTitle action={<Link href="/squad" className="text-[13px] text-muted">Chats</Link>}>Jouw squad</SectionTitle>
        <SquadPreview members={members.map((m) => ({ id: m.user_id, name: m.profile.display_name, avatar: m.profile.avatar_path ? avatarUrls.get(m.profile.avatar_path) ?? null : null, streak: m.stats.current, lastDate: m.stats.lastDate, checkedInToday: m.stats.checkedInToday, isMe: m.isMe, week: m.week.fraction, superBadi: crowned.has(m.user_id) }))} today={today} />
      </section>

      <section>
        <SectionTitle action={<Link href="/wall" className="text-[13px] text-muted">The Wall</Link>}>Nieuw van de squad</SectionTitle>
        <InspirationPreview items={inspiration} />
      </section>
    </Page>
  );
}

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<HeroSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
