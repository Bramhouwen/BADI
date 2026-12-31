"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowLeft, Download } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Page } from "@/components/ui/page";
import { useToast } from "@/components/ui/toast";
import { firstName } from "@/lib/utils";
import type { GroupWrapped, PersonalWrapped, SeasonStats } from "@/lib/wrapped";
import { formatDateNl } from "@/lib/dates";
import type { WrappedStatus } from "@/lib/dates";
import { renderRecapImage } from "./recap-image";
import { FilmCard } from "@/components/home/film-card";
import { FILM_PATH } from "@/lib/wrapped-film";

type Personal = PersonalWrapped & { avatarUrl: string | null; crowns: number };
export type Group = GroupWrapped & { prizesWon: number; challengesDone: number; crownWeeks: number };
export type Season = SeasonStats & {
  workouts: number;
  runKm: number;
  waterLiters: number;
  crowns: number;
  prizes: { brand: string; name: string }[];
  challengesDone: number;
};

const nl = (n: number) => new Intl.NumberFormat("nl-NL", { maximumFractionDigits: 1 }).format(n);

function Stat({ value, label }: { value: number | string; label: string }) {
  return (
    <div className="glass rounded-[24px] p-4">
      <div className="font-display text-[36px] leading-none text-ink">{value}</div>
      <div className="mt-1.5 text-[12.5px] leading-snug text-muted">{label}</div>
    </div>
  );
}

export function WrappedView({
  status,
  testOnly = false,
  endDate,
  dayOf,
  challengeName,
  meId,
  group,
  season,
  personal,
  memories,
}: {
  /** "interim": the tussenstand before the finale, without memories and recap image. */
  status: WrappedStatus | "interim";
  /** The admin's look at the interim Wrapped before the squad gets it. */
  testOnly?: boolean;
  endDate: string;
  dayOf: { day: number; total: number };
  challengeName: string;
  meId: string;
  group: Group;
  season: Season;
  personal: Personal[];
  memories: { id: string; url: string | null; caption: string | null }[];
}) {
  const reduce = useReducedMotion();
  const toast = useToast();
  const [exporting, setExporting] = useState(false);
  const me = personal.find((p) => p.member.id === meId);
  const interim = status === "interim";
  const finaleDate = formatDateNl(endDate, { day: "numeric", month: "long" });
  const fade = (i: number) => (reduce ? {} : { initial: { opacity: 0, y: 14 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: "-40px" }, transition: { delay: i * 0.05 } });

  async function exportRecap() {
    if (!me) return;
    setExporting(true);
    try {
      const blob = await renderRecapImage({ name: firstName(me.member.display_name), challengeName, personal: me, group, season });
      const url = URL.createObjectURL(blob);
      const file = new File([blob], "winter-arc-wrapped.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "Winter Arc Wrapped" });
      } else {
        const a = document.createElement("a");
        a.href = url;
        a.download = "winter-arc-wrapped.png";
        a.click();
      }
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      toast("Exporteren lukte niet op dit apparaat.", "error");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div>
      <Page className="space-y-8 pt-6">
        <motion.header {...fade(0)} data-hero className="relative z-[35] -mx-5 -mt-6 overflow-hidden rounded-b-[44px] bg-ink text-center text-paper">
          <Image src="/photos/leven/winter.jpg" alt="" fill priority sizes="(max-width: 512px) 100vw, 512px" className="object-cover object-[50%_70%]" />
          <span className="hero-shade absolute inset-0" aria-hidden />
          <Link href="/profile" aria-label="Terug" className="frost absolute left-5 z-10 flex h-11 w-11 items-center justify-center rounded-full text-paper" style={{ top: "calc(var(--sat) + 14px)" }}>
            <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={1.6} />
          </Link>
          <div className="relative px-6 pb-9" style={{ paddingTop: "calc(var(--sat) + 210px)" }}>
            <p className="text-[13px] text-paper/90">{status === "final" ? "Winter Arc Wrapped" : interim ? "Tussenstand" : "Voorlopige Wrapped"}</p>
            <h1 className="mt-2 text-balance font-display text-[clamp(33px,9.7vw,38px)] leading-[1.02] text-paper">
              {interim ? (
                "De Winter Arc tot nu toe"
              ) : (
                <>
                  We showed up.
                  <br />
                  We grew together.
                </>
              )}
            </h1>
            <p className="mx-auto mt-3 max-w-[32ch] text-[13.5px] leading-snug text-paper/90">
              {interim
                ? `Dag ${Math.min(dayOf.day, dayOf.total)} van ${dayOf.total}. Jullie cijfers tot en met vandaag. De volledige Wrapped volgt op ${finaleDate}.`
                : status === "final"
                  ? `Dit was ${challengeName}. Geen winnaar, geen podium: vier vrienden die bleven komen.`
                  : "De finale is bezig. Dit overzicht wordt definitief zodra de laatste check-ins binnen zijn."}
            </p>
          </div>
        </motion.header>

        {testOnly ? (
          <p className="rounded-[18px] bg-gold/25 px-4 py-3 text-center text-[13px] text-ink" role="note">
            Testweergave: alleen jij ziet dit. De squad ziet nog de aftelling tot de finale.
          </p>
        ) : null}

        {!interim ? (
          <motion.div {...fade(1)}>
            <FilmCard href={FILM_PATH} />
          </motion.div>
        ) : null}

        <motion.section {...fade(1)}>
          <h2 className="mb-3 font-display text-[26px] leading-tight text-ink">Samen</h2>
          <div className="grid grid-cols-2 gap-3 [&>*:last-child:nth-child(odd)]:col-span-2">
            <Stat value={group.totalCheckinDays} label="check-in dagen bij elkaar" />
            <Stat value={group.activeChallengeDays} label={`van ${interim ? Math.min(dayOf.day, dayOf.total) : group.challengeLength} dagen iemand actief`} />
            <Stat value={group.fullSquadDays} label="dagen met de hele squad" />
            <Stat value={group.longestStreakInGroup} label="langste streak in de groep" />
            <Stat value={group.totalPhotos} label="foto's op de Wall" />
            <Stat value={group.totalRecipes} label="recepten gedeeld" />
            <Stat value={group.totalCompliments} label="complimenten uitgedeeld" />
            <Stat value={group.prizesWon} label="prijzen van het Weekrad" />
            <Stat value={group.challengesDone} label="weekchallenges voltooid" />
          </div>
        </motion.section>

        {me ? (
          <motion.section {...fade(2)} className="tile rounded-[28px] p-5">
            <div className="flex items-center gap-3">
              <Avatar name={me.member.display_name} src={me.avatarUrl} size="lg" ring />
              <div>
                <p className="text-[13px] text-muted">Jouw Winter Arc</p>
                <h2 className="font-display text-[28px] leading-tight text-ink">{firstName(me.member.display_name)}</h2>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="font-display text-[36px] leading-none text-ink">{me.totalDays}</div>
                <div className="mt-1 text-[12.5px] text-muted">dagen</div>
              </div>
              <div>
                <div className="font-display text-[36px] leading-none text-ink">{me.longestStreak}</div>
                <div className="mt-1 text-[12.5px] text-muted">langste streak</div>
              </div>
              <div>
                <div className="font-display text-[36px] leading-none text-ink">{me.complimentsReceived}</div>
                <div className="mt-1 text-[12.5px] text-muted">complimenten</div>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 border-t border-ink/[0.06] pt-4 text-center">
              <div>
                <div className="font-display text-[28px] leading-none text-ink">{nl(season.points)}</div>
                <div className="mt-1 text-[12.5px] text-muted">punten</div>
              </div>
              <div>
                <div className="font-display text-[28px] leading-none text-ink">{nl(season.steps)}</div>
                <div className="mt-1 text-[12.5px] text-muted">stappen</div>
              </div>
              <div>
                <div className="font-display text-[28px] leading-none text-ink">{season.workouts}</div>
                <div className="mt-1 text-[12.5px] text-muted">{season.workouts === 1 ? "workout" : "workouts"}</div>
              </div>
            </div>
            <ul className="mt-4 space-y-1.5 text-sm">
              <li>
                <span className="text-muted">Waarvan bonus:</span> {nl(season.bonus)} punten
              </li>
              {season.bestWeek ? (
                <li>
                  <span className="text-muted">Beste week:</span> {season.bestWeek.points} punten, week van {formatDateNl(season.bestWeek.start, { day: "numeric", month: "long" })}
                </li>
              ) : null}
              {season.crowns > 0 ? (
                <li>
                  <span className="text-muted">Super Badi:</span> {season.crowns}x 👑
                </li>
              ) : null}
              {season.waterLiters > 0 ? (
                <li>
                  <span className="text-muted">Water:</span> {nl(season.waterLiters)} liter
                </li>
              ) : null}
              {season.runKm > 0 ? (
                <li>
                  <span className="text-muted">Hardgelopen:</span> {nl(season.runKm)} km
                </li>
              ) : null}
              {season.challengesDone > 0 ? (
                <li>
                  <span className="text-muted">Weekchallenges voltooid:</span> {season.challengesDone}
                </li>
              ) : null}
              <li>
                <span className="text-muted">Vaakst gekozen:</span> {me.topActivity ? `${me.topActivity.emoji} ${me.topActivity.label} (${me.topActivity.count}x)` : "nog geen check-ins"}
              </li>
              <li>
                <span className="text-muted">Gedeeld:</span> {me.photosShared} {me.photosShared === 1 ? "foto" : "foto's"} en {me.recipesShared} {me.recipesShared === 1 ? "recept" : "recepten"}
              </li>
              <li>
                <span className="text-muted">Uitgedeeld:</span> {me.complimentsSent} {me.complimentsSent === 1 ? "compliment" : "complimenten"}
              </li>
            </ul>
            {season.prizes.length > 0 ? (
              <div className="mt-4 rounded-[18px] bg-white/70 p-3">
                <p className="text-[13px] text-muted">Gewonnen met het Weekrad</p>
                <ul className="mt-1.5 space-y-1 text-sm">
                  {season.prizes.map((p, i) => (
                    <li key={i}>
                      🎁 {p.brand ? `${p.brand} ` : ""}
                      {p.name}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {interim ? null : (
              <Button variant="dark" className="mt-5 w-full" onClick={exportRecap} loading={exporting}>
                <Download className="h-4 w-4" /> Bewaar mijn recap als afbeelding
              </Button>
            )}
          </motion.section>
        ) : null}

        <motion.section {...fade(3)}>
          <h2 className="mb-3 font-display text-[26px] leading-tight text-ink">De squad</h2>
          <ul className="space-y-2">
            {personal.map((p) => (
              <li key={p.member.id} className="glass flex items-center gap-3 rounded-[22px] py-2.5 pl-3 pr-4">
                <Avatar name={p.member.display_name} src={p.avatarUrl} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="text-[14.5px] font-medium">{firstName(p.member.display_name)}</p>
                  <p className="text-xs text-muted">
                    {p.totalDays} dagen · streak {p.longestStreak} · {p.topActivity ? `${p.topActivity.emoji} ${p.topActivity.label}` : "nog geen check-ins"}
                    {p.crowns > 0 ? ` · 👑 ${p.crowns}x Super Badi` : ""}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </motion.section>

        {!interim && memories.length > 0 ? (
          <motion.section {...fade(4)}>
            <h2 className="mb-3 font-display text-[26px] leading-tight text-ink">Memories</h2>
            <div className="grid grid-cols-3 gap-2">
              {memories.map((m) => (
                <Link key={m.id} href={`/wall/${m.id}`} className="relative aspect-square overflow-hidden rounded-[18px] bg-white/70">
                  {m.url ? <Image src={m.url} alt={m.caption ?? "Herinnering"} fill sizes="33vw" className="object-cover" unoptimized /> : null}
                </Link>
              ))}
            </div>
          </motion.section>
        ) : null}

        {interim ? (
          <motion.footer {...fade(5)} className="glass rounded-[28px] px-6 py-8 text-center">
            <p className="text-[13px] text-muted">{finaleDate}</p>
            <p className="mt-2 font-display text-[28px] leading-[1.15] text-ink">De volledige Wrapped</p>
            <p className="mt-2 text-sm text-muted">Met jullie memories van de Wall en je recap als afbeelding.</p>
          </motion.footer>
        ) : (
          <motion.footer {...fade(5)} className="glass rounded-[28px] px-3 py-10 text-center">
            <p className="font-display text-[25px] leading-[1.2] text-ink">
              We showed up.
              <br />
              We grew together.
              <br />
              This was our Winter Arc.
            </p>
          </motion.footer>
        )}
      </Page>
    </div>
  );
}
