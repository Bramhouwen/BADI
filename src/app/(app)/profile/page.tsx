import { Suspense } from "react";
import Link from "next/link";
import { BookOpen, ChevronRight, Link2, LogOut, Sparkles } from "lucide-react";
import { loadSharing } from "@/lib/squad/data";
import { getSquad, requireContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { signedUrl } from "@/lib/storage";
import { formatDateNl, wrappedStatus } from "@/lib/dates";
import { INTERIM_WRAPPED_OPEN } from "@/lib/wrapped";
import { PhotoHero } from "@/components/ui/photo-hero";
import { Page } from "@/components/ui/page";
import { HeroSkeleton } from "@/components/ui/skeleton";
import { SectionTitle } from "@/components/ui/card";
import { IconBadge } from "@/components/ui/icon-badge";
import { ProfileForm } from "./profile-form";

import { SharingSettings } from "./sharing-settings";
import { BaddyMemory } from "./baddy-memory";
import { AnnouncementControls } from "./announcement-controls";
import { SpriteReleaseControls, type SpriteRow } from "./sprite-release-controls";
import { BuddySettings } from "./buddy-settings";
import { memberSprite } from "@/lib/sprites-server";
import { SPRITE_SHEETS, SPRITES_LIVE, spriteKey, unreleasedKeys } from "@/lib/sprites";
import { announcementSent } from "@/lib/announcement-server";
import { filmSent } from "@/lib/wrapped-film-server";
import { FilmControls } from "./film-controls";
import { PushSettings } from "./push-settings";
import { settingsFromRow } from "@/lib/notification-kinds";
import type { AlcoholException } from "@/lib/types";
import { MAX_ALCOHOL_EXCEPTIONS, WINTER_ARC } from "@/lib/constants";
import { cn } from "@/lib/utils";

export const metadata = { title: "Profiel" };

function Row({ href, icon: Icon, title, body }: { href: string; icon: typeof BookOpen; title: string; body: string }) {
  return (
    <Link href={href} className="glass flex items-center gap-3 rounded-[18px] py-2.5 pl-2.5 pr-4 hover:bg-blush/40">
      <IconBadge icon={Icon} size="md" />
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-medium text-text">{title}</span>
        <span className="block truncate text-xs text-muted">{body}</span>
      </span>
      <ChevronRight className="h-[18px] w-[18px] text-muted" strokeWidth={1.6} />
    </Link>
  );
}

async function Content() {
  const ctx = await requireContext();
  const supabase = await createClient();
  const [avatar, { data: exceptionRows }, sharing, { data: memoryRows }, { data: notifRow }] = await Promise.all([
    signedUrl("avatars", ctx.profile.avatar_path),
    supabase.from("alcohol_exceptions").select("*").eq("user_id", ctx.userId).eq("challenge_id", ctx.challenge.id).order("exception_date"),
    loadSharing(ctx.userId),
    supabase.from("coach_memories").select("id, content, source").eq("user_id", ctx.userId).order("created_at", { ascending: true }),
    supabase.from("notification_settings").select("*").eq("user_id", ctx.userId).maybeSingle(),
  ]);
  const exceptions = (exceptionRows ?? []) as AlcoholException[];
  const wrapped = wrappedStatus({ ...ctx.challenge, ...WINTER_ARC });
  const isAdmin = ctx.membership.role === "admin";
  const hasSprite = Boolean(await memberSprite(ctx.challenge.id, ctx.profile.display_name));
  const announced = isAdmin ? await announcementSent(supabase, ctx.challenge.id) : false;
  const filmWasSent = isAdmin && wrapped !== "not_yet" ? await filmSent(supabase, ctx.challenge.id) : false;
  let spriteRows: SpriteRow[] = [];
  if (isAdmin && unreleasedKeys().length > 0) {
    const [squad, { data: releaseRows }] = await Promise.all([getSquad(ctx.challenge.id), supabase.from("sprite_releases").select("sprite, released_at").eq("challenge_id", ctx.challenge.id)]);
    const releasedAt = new Map(((releaseRows ?? []) as { sprite: string; released_at: string }[]).map((r) => [r.sprite, r.released_at]));
    const names = new Set(squad.map((m) => spriteKey(m.profile.display_name)));
    spriteRows = unreleasedKeys().map((key) => ({
      key,
      name: key.charAt(0).toUpperCase() + key.slice(1),
      face: SPRITE_SHEETS[key].face,
      memberFound: names.has(key),
      releasedAt: releasedAt.get(key) ?? null,
    }));
  }

  return (
    <Page className="space-y-6">
      <PhotoHero src={avatar ?? "/photos/leven/beweging/mobiliteit.jpg"} unoptimized={Boolean(avatar)} position={avatar ? "50% 30%" : "50% 62%"} height={avatar ? 380 : 320} title="Profiel" subtitle={ctx.email ?? undefined} back="/" />

      <ProfileForm displayName={ctx.profile.display_name} avatarUrl={avatar} avatarPath={ctx.profile.avatar_path} userId={ctx.userId} />

      <section>
        <SectionTitle>BADI</SectionTitle>
        <div className="space-y-2.5">
          <Row href="/profile/principles" icon={BookOpen} title="De zeven principes" body="Waar deze challenge om draait." />
          {ctx.membership.role === "admin" ? <Row href="/profile/invite" icon={Link2} title="Squad uitnodigen" body="Maak uitnodigingslinks voor je vrienden." /> : null}
          <Row
            href="/wrapped"
            icon={Sparkles}
            title="Winter Arc Wrapped"
            body={wrapped === "final" ? "Jullie definitieve terugblik." : wrapped === "preliminary" ? "Voorlopige terugblik tijdens de finale." : INTERIM_WRAPPED_OPEN ? `Tussenstand tot nu toe. De volledige terugblik volgt op ${formatDateNl(WINTER_ARC.end_date, { day: "numeric", month: "long" })}.` : `Beschikbaar vanaf ${formatDateNl(WINTER_ARC.end_date, { day: "numeric", month: "long" })}.`}
          />
        </div>
      </section>

      {isAdmin && wrapped !== "not_yet" ? (
        <section aria-label="Winter Arc-film">
          <SectionTitle>Winter Arc-film</SectionTitle>
          <FilmControls sent={filmWasSent} final={wrapped === "final"} />
        </section>
      ) : null}

      {isAdmin && SPRITES_LIVE ? (
        <section aria-label="Aankondiging">
          <SectionTitle>Aankondiging</SectionTitle>
          <AnnouncementControls sent={announced} />
        </section>
      ) : null}

      {SPRITES_LIVE && spriteRows.length > 0 ? (
        <section aria-label="Poppetjes vrijgeven">
          <SectionTitle>Poppetjes vrijgeven</SectionTitle>
          <SpriteReleaseControls rows={spriteRows} />
        </section>
      ) : null}

      {hasSprite ? (
        <section aria-label="Poppetje">
          <SectionTitle>Poppetje</SectionTitle>
          <BuddySettings />
        </section>
      ) : null}

      <section id="meldingen">
        <SectionTitle>Meldingen</SectionTitle>
        <PushSettings publicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? null} initial={settingsFromRow((notifRow ?? null) as Record<string, unknown> | null)} />
      </section>

      <section id="baddy-geheugen">
        <SectionTitle action={<Link href="/coach" className="text-[13px] text-muted">Naar Baddy</Link>}>Wat Baddy weet</SectionTitle>
        <p className="mb-2.5 px-0.5 text-[12.5px] leading-snug text-muted">Alleen jij en Baddy zien dit. Baddy houdt er bij elk advies rekening mee.</p>
        <BaddyMemory initial={(memoryRows ?? []) as { id: string; content: string; source: "coach" | "member" }[]} />
      </section>

      <section id="zichtbaarheid">
        <SectionTitle action={<Link href={`/squad/${ctx.userId}`} className="text-[13px] text-muted">Mijn profiel</Link>}>Zichtbaarheid</SectionTitle>
        <p className="mb-2.5 px-0.5 text-[12.5px] leading-snug text-muted">Squadleden zien alleen wat je hier aanzet. Uitzetten werkt direct.</p>
        <SharingSettings initial={sharing} />
      </section>

      <section>
        <SectionTitle action={<Link href="/checkin" className="text-[13px] text-muted">Naar check-in</Link>}>Jokers</SectionTitle>
        <div className="glass rounded-[20px] p-4">
          <p className="text-[13px] leading-snug text-muted">
            Je hebt twee jokers voor een bewust alcoholmoment. Je zet ze in via je check-in; de squad ziet dat.
          </p>
          <div className="mt-3 flex gap-2">
            {Array.from({ length: MAX_ALCOHOL_EXCEPTIONS }).map((_, i) => {
              const used = exceptions[i];
              return (
                <span key={i} className={cn("flex flex-1 items-center gap-2 rounded-[14px] px-3 py-2 text-[12.5px]", used ? "bg-blush text-ink" : "border border-dashed border-ink/20 text-muted")}>
                  <span aria-hidden>🃏</span>
                  {used ? formatDateNl(used.exception_date, { day: "numeric", month: "short" }) : "Nog beschikbaar"}
                </span>
              );
            })}
          </div>
        </div>
      </section>

      <form action="/auth/signout" method="post">
        <button type="submit" className="flex w-full items-center justify-center gap-2 rounded-full border border-ink/10 bg-white py-3 text-sm font-medium text-ink hover:bg-blush">
          <LogOut className="h-4 w-4" /> Uitloggen
        </button>
      </form>
      <p className="text-center text-[12px] text-muted">
        {ctx.challenge.name} · {formatDateNl(ctx.challenge.start_date, { day: "numeric", month: "short" })} t/m {formatDateNl(ctx.challenge.end_date, { day: "numeric", month: "short", year: "numeric" })}
      </p>
    </Page>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<HeroSkeleton />}>
      <Content />
    </Suspense>
  );
}
