import { Suspense } from "react";
import Link from "next/link";
import { Camera, Inbox } from "lucide-react";
import { getSquad, requireContext, rotateMembers } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { challengeDay, todayKey } from "@/lib/dates";
import { computeStreakStats } from "@/lib/streaks";
import { currentSuperBadi } from "@/lib/super-badi-server";
import { firstName } from "@/lib/utils";
import { Page } from "@/components/ui/page";
import { HeroButton, PhotoHero } from "@/components/ui/photo-hero";
import { HeroSkeleton } from "@/components/ui/skeleton";
import { Avatar } from "@/components/ui/avatar";
import { MemberAvatar } from "@/components/ui/member-avatar";
import { weekScore, weekStartOf } from "@/lib/checkin-plan";
import { loadBonusItems } from "@/lib/bonus";
import { RealtimeRefresher } from "@/components/app/realtime-refresher";
import { PushPrompt } from "@/components/app/push-prompt";
import { loadChatList, loadPeople } from "@/lib/chat-data";
import { ChatList } from "./chat-list";
import { cn } from "@/lib/utils";

export const metadata = { title: "Squad" };

async function Content() {
  const ctx = await requireContext();
  const supabase = await createClient();
  const now = new Date();
  const today = todayKey(now, ctx.challenge.timezone);
  const day = challengeDay(ctx.challenge, now);

  const weekStart = weekStartOf(today);
  const [squad, people, { data: checkinRows }, { count: unreadCount }, { data: jokerRows }, { data: stepRows }, bonusItems] = await Promise.all([
    getSquad(ctx.challenge.id),
    loadPeople(ctx),
    supabase.from("daily_checkins").select("user_id, checkin_date, activities, created_at").eq("challenge_id", ctx.challenge.id),
    supabase.from("compliments").select("id", { count: "exact", head: true }).eq("receiver_id", ctx.userId).is("read_at", null),
    supabase.from("alcohol_exceptions").select("user_id, exception_date").eq("challenge_id", ctx.challenge.id).gte("exception_date", weekStart),
    supabase.from("step_logs").select("user_id, log_date, steps").eq("challenge_id", ctx.challenge.id).gte("log_date", weekStart),
    loadBonusItems(ctx.challenge.id, weekStart, ctx.challenge.timezone),
  ]);
  const steps = (stepRows ?? []) as { user_id: string; log_date: string; steps: number }[];
  const chats = await loadChatList(ctx, people);

  const checkins = (checkinRows ?? []) as { user_id: string; checkin_date: string; activities: string[]; created_at: string }[];
  const jokers = (jokerRows ?? []) as { user_id: string; exception_date: string }[];
  const avatarOf = (id: string) => people.find((p) => p.id === id)?.avatar ?? null;

  const members = rotateMembers(squad, day).map((m) => {
    const stats = computeStreakStats(checkins.filter((c) => c.user_id === m.user_id).map((c) => c.checkin_date), today);
    return {
      id: m.user_id,
      name: m.profile.display_name,
      avatar: avatarOf(m.user_id),
      streak: stats.current,
      checkedInToday: stats.checkedInToday,
      isMe: m.user_id === ctx.userId,
      week: weekScore(
        weekStart,
        checkins.filter((c) => c.user_id === m.user_id && c.checkin_date >= weekStart),
        jokers.filter((j) => j.user_id === m.user_id).map((j) => j.exception_date),
        steps.filter((s) => s.user_id === m.user_id),
        bonusItems.filter((b) => b.user_id === m.user_id),
      ),
    };
  });

  // Super Badi: the winner of last week, all week long.
  const crowned = await currentSuperBadi(ctx);

  return (
    <Page className="space-y-5">
      <RealtimeRefresher channel={`squad:${ctx.challenge.id}`} tables={["daily_checkins", "compliments", "squad_messages", "direct_reads"]} />
      <PhotoHero
        src="/photos/leven/squad.jpg"
        position="50% 45%"
        eyebrow={`${ctx.challenge.name} · ${squad.length} vrienden`}
        title="Jouw squad"
        height={360}
        actions={
          <>
            <Link href="/coach" className="frost flex h-11 items-center gap-1.5 rounded-full py-1 pl-1 pr-3 text-[12.5px] font-medium text-paper" aria-label="Baddy de Coach">
              <Avatar name="Baddy" src="/brand/baddy.jpg" size="xs" className="h-9 w-9 ring-0" />
              Baddy
            </Link>
            <HeroButton href="/wall" label="The Wall">
              <Camera className="h-[18px] w-[18px]" strokeWidth={1.6} />
            </HeroButton>
            <HeroButton href="/squad/compliments" label="Ontvangen complimenten" badge={(unreadCount ?? 0) > 0}>
              <Inbox className="h-[18px] w-[18px]" strokeWidth={1.6} />
            </HeroButton>
          </>
        }
      >
      <section aria-label="Leden" className="glass rounded-[26px] px-3 py-3">
        <ul className="grid grid-cols-4 gap-1 pt-3">
          {members.map((m) => (
            <li key={m.id}>
              <Link href={`/squad/${m.id}`} className="flex flex-col items-center gap-1.5 rounded-[16px] py-1 hover:bg-blush/40" aria-label={`Profiel van ${firstName(m.name)}`}>
                <MemberAvatar userId={m.id} name={m.name} src={m.avatar} size={56} progress={m.week.fraction} crown={crowned.has(m.id)} />
                <span className="max-w-full truncate text-[12.5px] font-medium text-text">
                  {firstName(m.name)}
                  {m.isMe ? <span className="text-muted"> (jij)</span> : null}
                </span>
                <span className={cn("rounded-full px-2 py-0.5 text-[12px] font-medium tabular-nums", m.streak > 0 ? "bg-blush text-ink" : "bg-blush/60 text-muted")}>
                  {m.streak} {m.streak === 1 ? "dag" : "dagen"}
                </span>
              </Link>
            </li>
          ))}
          {squad.length < 4
            ? Array.from({ length: 4 - squad.length }).map((_, i) => (
                <li key={`free-${i}`}>
                  {ctx.membership.role === "admin" ? (
                    <Link href="/profile/invite" className="flex flex-col items-center gap-1.5 rounded-[16px] py-1 hover:bg-blush/40" aria-label="Nodig een vriend uit">
                      <span className="flex h-[66px] w-[66px] items-center justify-center rounded-full border border-dashed border-ink/25 text-[20px] text-muted">+</span>
                      <span className="text-[12.5px] font-medium text-muted">Uitnodigen</span>
                    </Link>
                  ) : (
                    <div className="flex flex-col items-center gap-1.5 py-1">
                      <span className="h-[66px] w-[66px] rounded-full border border-dashed border-ink/20" />
                      <span className="text-[12.5px] text-muted">Vrij</span>
                    </div>
                  )}
                </li>
              ))
            : null}
        </ul>
      </section>
      </PhotoHero>

      <PushPrompt publicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? null} />

      <section aria-label="Chats">
        <h2 className="mb-1.5 px-0.5 font-display text-[24px] text-ink">Gesprekken</h2>
        <ChatList items={chats} people={people} me={ctx.userId} today={today} tz={ctx.challenge.timezone} />
      </section>
    </Page>
  );
}

export default function SquadPage() {
  return (
    <Suspense fallback={<HeroSkeleton />}>
      <Content />
    </Suspense>
  );
}
