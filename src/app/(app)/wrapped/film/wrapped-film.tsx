"use client";

import Image from "next/image";
import Link from "next/link";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Pause, Play, RotateCcw, X } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Wordmark } from "@/components/ui/wordmark";
import { formatDateNl } from "@/lib/dates";
import { computeAwards, filmScenes, marathonsIn, sceneId, stepsToKm, type AwardKey, type FilmData, type SceneKey } from "@/lib/wrapped-film";

const nl = (n: number) => new Intl.NumberFormat("nl-NL").format(n);
const ease = [0.22, 1, 0.36, 1] as const;

/** Counts up from 0 to the value once the scene is on screen. */
function CountUp({ value, ms = 1600, delay = 0.3 }: { value: number; ms?: number; delay?: number }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(reduce ? value : 0);
  useEffect(() => {
    if (reduce) return;
    let raf = 0;
    const startAt = performance.now() + delay * 1000;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - startAt) / ms));
      setShown(Math.round(value * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, ms, delay, reduce]);
  return <span className="tabular-nums">{nl(shown)}</span>;
}

/** Fades and lifts in after a delay; the building block of every scene. */
function Rise({ delay = 0, children, className }: { delay?: number; children: React.ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div className={className} initial={reduce ? { opacity: 0 } : { opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay, ease }}>
      {children}
    </motion.div>
  );
}

function Label({ children, delay = 0.1 }: { children: React.ReactNode; delay?: number }) {
  return (
    <Rise delay={delay}>
      <p className="text-[11px] font-medium uppercase tracking-[0.32em] text-[#f8f4ee]/75">{children}</p>
    </Rise>
  );
}

/** A full-bleed photo that slowly zooms, under a warm shade so the text stays readable. */
function Backdrop({ src, fallback, position = "50% 50%" }: { src?: string; fallback: string; position?: string }) {
  const reduce = useReducedMotion();
  const own = Boolean(src);
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden>
      <motion.div className="absolute inset-0" initial={{ scale: 1.12 }} animate={{ scale: reduce ? 1.12 : 1 }} transition={{ duration: 7, ease: "linear" }}>
        <Image
          src={src ?? fallback}
          alt=""
          fill
          priority
          unoptimized={own}
          sizes="(max-width: 512px) 100vw, 512px"
          className="object-cover"
          style={{ objectPosition: own ? "50% 35%" : position }}
        />
      </motion.div>
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(47,40,37,0.62)_0%,rgba(47,40,37,0.5)_45%,rgba(47,40,37,0.88)_100%)]" />
    </div>
  );
}

function Big({ children }: { children: React.ReactNode }) {
  return <div className="font-display text-[clamp(84px,27vw,120px)] leading-[0.9] text-[#f8f4ee]">{children}</div>;
}

/** One scene. Memoised: the clock ticks every frame, a scene only redraws when it changes. */
const SceneView = memo(function SceneView({ k, awardKey, film, memIndex }: { k: SceneKey; awardKey?: AwardKey; film: FilmData; memIndex: number }) {
  const reduce = useReducedMotion();
  const km = stepsToKm(film.steps);
  const marathons = marathonsIn(km);
  const range = `${formatDateNl(film.startDate, { day: "numeric", month: "long" })} t/m ${formatDateNl(film.endDate, { day: "numeric", month: "long" })}`;

  switch (k) {
    case "intro":
      return (
        <>
          <Backdrop src={film.backdrops.intro} fallback="/photos/leven/winter.jpg" position="50% 70%" />
          <div className="relative flex h-full flex-col justify-end px-7 pb-[18%]">
            <Label>{film.challengeName}</Label>
            <Rise delay={0.45}>
              <h2 className="mt-3 font-display text-[clamp(48px,15vw,64px)] leading-[0.95] text-[#f8f4ee]">
                {film.days} dagen.
                <br />
                {film.members.length} vrienden.
              </h2>
            </Rise>
            <div className="mt-6 flex -space-x-3">
              {film.members.map((m, i) => (
                <motion.div key={m.id} initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.3 + i * 0.22, type: "spring", stiffness: 260, damping: 18 }}>
                  <Avatar name={m.name} src={m.avatarUrl} size="lg" className="ring-2 ring-[#f8f4ee]" />
                </motion.div>
              ))}
            </div>
            <Rise delay={2.4}>
              <p className="mt-5 text-[14px] text-[#f8f4ee]/80">{range}</p>
            </Rise>
          </div>
        </>
      );

    case "checkins":
      return (
        <>
          <Backdrop src={film.backdrops.checkins} fallback="/photos/leven/checkin.jpg" />
          <div className="relative flex h-full flex-col justify-center px-7">
            <Label>Check-ins</Label>
            <Rise delay={0.3} className="mt-4">
              <Big>
                <CountUp value={film.checkinDays} />
              </Big>
            </Rise>
            <Rise delay={0.8}>
              <p className="mt-5 font-display text-[28px] leading-tight text-[#f8f4ee]">keer ingecheckt, bij elkaar.</p>
            </Rise>
            <Rise delay={2.2}>
              <p className="mt-6 max-w-[30ch] text-[15px] leading-snug text-[#f8f4ee]/85">
                Op {film.activeDays} van de {film.days} dagen was iemand van jullie bezig.
              </p>
            </Rise>
          </div>
        </>
      );

    case "together":
      return (
        <div className="relative flex h-full flex-col justify-center px-7">
          <Label>Samen</Label>
          <div className="relative mt-8 flex h-24 items-center justify-center">
            {film.members.map((m, i) => {
              const from = (i - (film.members.length - 1) / 2) * 120;
              return (
                <motion.div
                  key={m.id}
                  className="absolute"
                  initial={{ x: reduce ? from * 0.45 : from * 1.6, opacity: 0 }}
                  animate={{ x: from * 0.45, opacity: 1 }}
                  transition={{ delay: 0.3 + i * 0.12, duration: 1.4, ease }}
                >
                  <Avatar name={m.name} src={m.avatarUrl} size="lg" className="ring-2 ring-[#2f2825]" />
                </motion.div>
              );
            })}
          </div>
          {film.fullSquadDays > 0 ? (
            <Rise delay={1.3} className="mt-8">
              <Big>
                <CountUp value={film.fullSquadDays} delay={1.3} ms={1100} />
              </Big>
              <p className="mt-5 font-display text-[28px] leading-tight text-[#f8f4ee]">dagen checkte de hele squad in.</p>
            </Rise>
          ) : null}
          {film.longestStreak > 0 ? (
            <Rise delay={2.8}>
              <p className="mt-6 max-w-[30ch] text-[15px] leading-snug text-[#f8f4ee]/85">De langste reeks in de groep: {film.longestStreak} dagen op rij.</p>
            </Rise>
          ) : null}
        </div>
      );

    case "steps":
      return (
        <>
          <Backdrop src={film.backdrops.steps} fallback="/photos/leven/beweging/wandelen.jpg" />
          <div className="relative flex h-full flex-col justify-center px-7">
            <Label>Stappen</Label>
            <Rise delay={0.3} className="mt-4">
              <div className="font-display text-[clamp(56px,17vw,80px)] leading-[0.95] text-[#f8f4ee]">
                <CountUp value={film.steps} ms={2200} />
              </div>
            </Rise>
            <Rise delay={0.8}>
              <p className="mt-3 font-display text-[28px] leading-tight text-[#f8f4ee]">stappen, samen gezet.</p>
            </Rise>
            {km > 0 ? (
              <Rise delay={2.6}>
                <p className="mt-6 max-w-[30ch] text-[15px] leading-snug text-[#f8f4ee]/85">
                  Ongeveer {nl(km)} km{marathons >= 1 ? `, ruim ${marathons === 1 ? "één marathon" : `${marathons} marathons`}` : ""}.
                </p>
              </Rise>
            ) : null}
          </div>
        </>
      );

    case "kitchen": {
      const rows = [
        { n: film.recipes, text: film.recipes === 1 ? "recept in de Kitchen" : "recepten in de Kitchen", emoji: "🥑" },
        { n: film.photos, text: film.photos === 1 ? "foto op de Wall" : "foto's op de Wall", emoji: "📸" },
        { n: film.compliments, text: film.compliments === 1 ? "compliment" : "complimenten", emoji: "💌" },
        { n: film.prizes, text: film.prizes === 1 ? "prijs van het Weekrad" : "prijzen van het Weekrad", emoji: "🎁" },
      ].filter((r) => r.n > 0);
      return (
        <>
          <Backdrop src={film.backdrops.kitchen} fallback="/photos/leven/kitchen.jpg" />
          <div className="relative flex h-full flex-col justify-center px-7">
            <Label>Gedeeld</Label>
            <div className="mt-6 space-y-5">
              {rows.map((r, i) => (
                <Rise key={r.text} delay={0.4 + i * 0.7}>
                  <div className="flex items-baseline gap-4">
                    <span className="min-w-[1.3ch] font-display text-[64px] leading-none text-[#f8f4ee]">
                      <CountUp value={r.n} delay={0.4 + i * 0.7} ms={900} />
                    </span>
                    <span className="text-[18px] leading-snug text-[#f8f4ee]/90">
                      {r.text} <span aria-hidden>{r.emoji}</span>
                    </span>
                  </div>
                </Rise>
              ))}
            </div>
          </div>
        </>
      );
    }

    case "awards":
      return (
        <div className="relative flex h-full flex-col items-center justify-center px-7 text-center">
          <motion.div className="text-[72px] leading-none" initial={{ scale: 0.4, rotate: -12, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ delay: 0.2, type: "spring", stiffness: 180, damping: 12 }} aria-hidden>
            🏆
          </motion.div>
          <Rise delay={0.7}>
            <p className="mt-8 text-[11px] font-medium uppercase tracking-[0.32em] text-[#f8f4ee]/75">Winter Arc 2026</p>
            <h2 className="mt-3 font-display text-[clamp(48px,15vw,64px)] leading-[0.95] text-[#f8f4ee]">
              De BADI
              <br />
              Awards
            </h2>
          </Rise>
        </div>
      );

    case "award":
      return awardKey ? <AwardScene film={film} awardKey={awardKey} /> : null;

    case "squad":
      return (
        <>
          <Backdrop src={film.backdrops.squad} fallback="/photos/leven/squad.jpg" />
          <div className="relative flex h-full flex-col justify-center px-6">
            <Label>De squad</Label>
            <div className="mt-6 space-y-3">
              {film.members.map((m, i) => (
                <motion.div
                  key={m.id}
                  className="flex items-center gap-3 rounded-[22px] bg-[#f8f4ee]/12 p-3 backdrop-blur-md"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, x: i % 2 ? 40 : -40 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 + i * 0.6, duration: 0.8, ease }}
                >
                  <Avatar name={m.name} src={m.avatarUrl} size="lg" />
                  <div className="min-w-0">
                    <p className="font-display text-[24px] leading-tight text-[#f8f4ee]">{m.name}</p>
                    <p className="text-[13.5px] text-[#f8f4ee]/80">
                      {m.days} {m.days === 1 ? "dag" : "dagen"} ingecheckt
                      {m.topActivity ? ` · ${m.topActivity.emoji} ${m.topActivity.label}` : ""}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </>
      );

    case "memories":
      return <Memories film={film} index={memIndex} />;

    case "outro":
      return (
        <div className="relative flex h-full flex-col items-center justify-center px-7 text-center">
          <Rise delay={0.2}>
            <Wordmark size={30} light tagline="Winter Arc 2026" />
          </Rise>
          <Rise delay={0.8}>
            <h2 className="mt-10 font-display text-[clamp(40px,12vw,52px)] leading-[1.0] text-[#f8f4ee]">
              We showed up.
              <br />
              We grew together.
            </h2>
          </Rise>
          <Rise delay={1.8}>
            <p className="mt-5 text-[15px] text-[#f8f4ee]/85">Dit was onze Winter Arc.</p>
          </Rise>
          <Rise delay={2.8}>
            <p className="mt-10 text-[11px] font-medium uppercase tracking-[0.32em] text-[#f8f4ee]/70">Volgende</p>
            <p className="mt-2 font-display text-[26px] text-[#f8f4ee]">Marathon Amsterdam 2027</p>
          </Rise>
        </div>
      );
  }
});

/** One award: the winner big in the spotlight, then everyone's real number. */
function AwardScene({ film, awardKey }: { film: FilmData; awardKey: AwardKey }) {
  const reduce = useReducedMotion();
  const award = computeAwards(film.members).find((a) => a.key === awardKey);
  if (!award) return null;
  const byId = new Map(film.members.map((m) => [m.id, m]));
  const winners = award.winners.map((id) => byId.get(id)!).filter(Boolean);
  const top = award.ranking[0]?.value ?? 0;
  const names = winners.map((w) => w.name);
  const winnerLine = names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} en ${names[names.length - 1]}`;
  return (
    <div className="relative flex h-full flex-col px-7" style={{ paddingTop: "calc(var(--sat) + 96px)" }}>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[70%] bg-[radial-gradient(ellipse_at_50%_35%,rgba(184,154,106,0.38)_0%,rgba(184,154,106,0)_65%)]" aria-hidden />
      <div className="relative text-center">
        <Rise delay={0.1}>
          <p className="text-[11px] font-medium uppercase tracking-[0.32em] text-[#f8f4ee]/75">
            <span aria-hidden>{award.emoji}</span> {award.title}
          </p>
        </Rise>
        <div className="mt-7 flex justify-center gap-3">
          {winners.map((w, i) => (
            <motion.div
              key={w.id}
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.5, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ delay: 0.9 + i * 0.15, type: "spring", stiffness: 200, damping: 15 }}
            >
              <Avatar name={w.name} src={w.avatarUrl} size="xl" className="ring-[3px] ring-[#b89a6a] shadow-[0_0_60px_-6px_rgba(184,154,106,0.8)]" />
            </motion.div>
          ))}
        </div>
        <Rise delay={1.5}>
          <p className="mt-5 font-display text-[clamp(38px,11vw,48px)] leading-[1.0] text-[#f8f4ee]">{winnerLine}</p>
          <p className="mt-2 text-[16px] text-[#f8f4ee]/90">
            <span className="tabular-nums font-medium">
              <CountUp value={top} delay={1.6} ms={1100} />
            </span>{" "}
            {award.unit(top)}
            {winners.length > 1 ? ", gedeeld" : ""}
          </p>
        </Rise>
      </div>
      <div className="relative mt-12 space-y-1.5">
        {award.ranking.map((r, i) => {
          const m = byId.get(r.id);
          if (!m) return null;
          const win = award.winners.includes(r.id);
          return (
            <motion.div
              key={r.id}
              className={`flex items-center gap-3 rounded-full py-1.5 pl-1.5 pr-4 ${win ? "bg-[#b89a6a]/30" : "bg-[#f8f4ee]/10"}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 2.4 + i * 0.18, duration: 0.5, ease }}
            >
              <Avatar name={m.name} src={m.avatarUrl} size="xs" />
              <span className="flex-1 text-[14px] text-[#f8f4ee]">{m.name}</span>
              <span className="tabular-nums text-[14px] text-[#f8f4ee]/90">{nl(r.value)}</span>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

/** The Wall photos, one after another, each with a slow zoom. Follows the scene clock, so pause holds the photo. */
function Memories({ film, index: i }: { film: FilmData; index: number }) {
  const reduce = useReducedMotion();
  const n = film.memories.length;
  const photo = film.memories[Math.max(0, Math.min(n - 1, Number.isFinite(i) ? i : 0))];
  if (!photo) return null;
  return (
    <div className="relative h-full">
      <AnimatePresence>
        <motion.div key={photo.id} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.7 }}>
          <motion.div className="absolute inset-0" initial={{ scale: 1.08 }} animate={{ scale: reduce ? 1.08 : 1 }} transition={{ duration: 3, ease: "linear" }}>
            {/* Signed storage URLs: shown as is, like elsewhere for Wall photos. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.url} alt={photo.caption ?? "Foto van de Wall"} className="h-full w-full object-cover" />
          </motion.div>
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(47,40,37,0.45)_0%,rgba(47,40,37,0)_35%,rgba(47,40,37,0)_60%,rgba(47,40,37,0.8)_100%)]" />
        </motion.div>
      </AnimatePresence>
      <div className="absolute inset-x-0 top-[12%] px-7">
        <Label delay={0}>Memories</Label>
      </div>
      {photo.caption ? (
        <motion.p key={`c-${photo.id}`} className="absolute inset-x-0 bottom-[12%] px-7 font-display text-[24px] leading-snug text-[#f8f4ee]" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4, duration: 0.7 }}>
          {photo.caption}
        </motion.p>
      ) : null}
    </div>
  );
}

/**
 * The squad's Winter Arc film: story-style scenes that play by themselves.
 * Tap right for the next scene, left for the previous one, hold to pause.
 */
export function WrappedFilm({ film, final }: { film: FilmData; final: boolean }) {
  const scenes = useMemo(() => filmScenes(film), [film]);
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [run, setRun] = useState(0);
  const elapsed = useRef(0);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef(false);
  const scene = scenes[index];
  const last = index === scenes.length - 1;
  const memIndex = scene.key === "memories" ? Math.max(0, Math.min(film.memories.length - 1, Math.floor(progress * film.memories.length))) : 0;

  const go = useCallback(
    (to: number) => {
      elapsed.current = 0;
      setProgress(0);
      setIndex(Math.max(0, Math.min(scenes.length - 1, to)));
    },
    [scenes.length],
  );

  // The clock: advances the current scene unless paused or on the last scene.
  useEffect(() => {
    if (!started || paused || last || document.visibilityState === "hidden") return;
    let raf = 0;
    let prev = performance.now();
    const tick = (now: number) => {
      elapsed.current += now - prev;
      prev = now;
      const p = Math.min(1, elapsed.current / scene.ms);
      setProgress(p);
      if (p >= 1) go(index + 1);
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [started, paused, last, scene.ms, index, go]);

  // Pause when the app goes to the background, so nobody misses a scene.
  useEffect(() => {
    const onVis = () => setPaused(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  useEffect(() => {
    if (!started) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(index + 1);
      if (e.key === "ArrowLeft") go(index - 1);
      if (e.key === " ") {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [started, index, go]);

  function onPointerDown() {
    held.current = false;
    holdTimer.current = setTimeout(() => {
      held.current = true;
      setPaused(true);
    }, 220);
  }

  function onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    if (held.current) {
      held.current = false;
      setPaused(false);
      return;
    }
    if (last) return;
    const rect = e.currentTarget.getBoundingClientRect();
    go(e.clientX - rect.left < rect.width * 0.3 ? index - 1 : index + 1);
  }

  function replay() {
    setRun((r) => r + 1);
    setPaused(false);
    go(0);
  }

  return (
    <div className="fixed inset-0 z-[70] bg-[#2f2825] text-[#f8f4ee]" role="region" aria-label="Winter Arc-film">
      <div className="relative mx-auto h-full max-w-md overflow-hidden bg-[radial-gradient(ellipse_at_top,#6b5b52_0%,#443a35_45%,#2f2825_100%)]">
        {!started ? (
          <div className="relative flex h-full flex-col items-center justify-center px-7 text-center">
            <Backdrop src={film.backdrops.intro} fallback="/photos/leven/winter.jpg" position="50% 70%" />
            <Link href="/wrapped" aria-label="Sluiten" className="absolute right-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-[#f8f4ee]/15 backdrop-blur-md" style={{ top: "calc(var(--sat) + 14px)" }}>
              <X className="h-5 w-5" strokeWidth={1.6} />
            </Link>
            <div className="relative">
              <Wordmark size={34} light tagline="Winter Arc 2026" />
              <h1 className="mt-10 font-display text-[clamp(44px,13vw,56px)] leading-[0.95]">Onze film</h1>
              <p className="mx-auto mt-4 max-w-[28ch] text-[15px] leading-snug text-[#f8f4ee]/85">
                {film.days} dagen, {film.members.length} vrienden en de BADI Awards.{final ? "" : " Voorlopige cijfers: de laatste check-ins kunnen nog binnenkomen."}
              </p>
              <button
                type="button"
                onClick={() => setStarted(true)}
                className="mx-auto mt-10 flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[#f8f4ee] text-[#443a35] shadow-[0_10px_40px_-8px_rgba(0,0,0,0.5)] transition active:scale-95"
                aria-label="Speel de film af"
              >
                <Play className="ml-1 h-7 w-7" fill="currentColor" strokeWidth={0} />
              </button>
              <p className="mt-4 text-[12.5px] text-[#f8f4ee]/70">Tik rechts voor verder, links voor terug. Vasthouden is pauze.</p>
            </div>
          </div>
        ) : (
          <>
            <div className="absolute inset-0 touch-none select-none" onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={() => holdTimer.current && clearTimeout(holdTimer.current)}>
              <motion.div key={`${run}-${sceneId(scene)}`} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }}>
                <SceneView k={scene.key} awardKey={scene.award} film={film} memIndex={memIndex} />
              </motion.div>
            </div>

            <div className="pointer-events-none absolute inset-x-0 top-0 z-10 px-3" style={{ paddingTop: "calc(var(--sat) + 10px)" }}>
              <div className="flex gap-1">
                {scenes.map((s, i) => (
                  <div key={sceneId(s)} className="h-[3px] flex-1 overflow-hidden rounded-full bg-[#f8f4ee]/25">
                    <div className="h-full rounded-full bg-[#f8f4ee]" style={{ width: `${i < index ? 100 : i === index ? (last ? 100 : progress * 100) : 0}%` }} />
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between">
                <Wordmark size={18} light />
                <div className="pointer-events-auto flex gap-2">
                  {!last ? (
                    <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Verder afspelen" : "Pauze"} className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f8f4ee]/15 backdrop-blur-md">
                      {paused ? <Play className="ml-0.5 h-4 w-4" fill="currentColor" strokeWidth={0} /> : <Pause className="h-4 w-4" fill="currentColor" strokeWidth={0} />}
                    </button>
                  ) : null}
                  <Link href="/wrapped" aria-label="Sluiten" className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f8f4ee]/15 backdrop-blur-md">
                    <X className="h-[18px] w-[18px]" strokeWidth={1.6} />
                  </Link>
                </div>
              </div>
            </div>

            {last ? (
              <motion.div className="absolute inset-x-0 bottom-0 z-10 flex gap-2 px-6" style={{ paddingBottom: "calc(var(--sab) + 24px)" }} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 3.4, duration: 0.6 }}>
                <button type="button" onClick={replay} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#f8f4ee]/15 text-[15px] font-medium backdrop-blur-md">
                  <RotateCcw className="h-4 w-4" strokeWidth={1.8} />
                  Opnieuw
                </button>
                <Link href="/wrapped" className="flex h-12 flex-1 items-center justify-center rounded-full bg-[#f8f4ee] text-[15px] font-medium text-[#443a35]">
                  Naar je Wrapped
                </Link>
              </motion.div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
