/**
 * The squad's Winter Arc film: a short story-style film in the app that looks
 * back on the challenge together. The admin sends it once; Baddy then posts it
 * in the squad chat and everyone gets a push. Whether it was sent is read from
 * that chat message, so no extra table is needed.
 */
export const FILM_PATH = "/wrapped/film";

export const FILM = {
  /** Baddy's message in the squad chat; also the marker that it was sent. */
  chat: `🎬 De Winter Arc-film staat klaar. 61 dagen van jullie vieren, met de BADI Awards. ${FILM_PATH}`,
  push: { title: "De Winter Arc-film staat klaar 🎬", body: "61 dagen samen, met de BADI Awards. Tik om hem te bekijken." },
} as const;

/** A rough stride of 0,75 m: only used for an approximate distance, always labelled as such. */
const STRIDE_M = 0.75;
const MARATHON_KM = 42.195;

/** Approximate kilometres for a number of steps, rounded to whole km. */
export function stepsToKm(steps: number): number {
  return Math.round((Math.max(0, steps) * STRIDE_M) / 1000);
}

/** How many whole marathons fit in a distance in km. */
export function marathonsIn(km: number): number {
  return Math.floor(Math.max(0, km) / MARATHON_KM);
}

/** Sum of steps within a period; rows outside it are ignored. */
export function sumSteps(rows: readonly { log_date: string; steps: number }[], start: string, end: string): number {
  return rows.reduce((n, r) => (r.log_date >= start && r.log_date <= end ? n + (r.steps ?? 0) : n), 0);
}

/**
 * Hand-picked Wall photos (by post id) that fit what each scene says, chosen
 * from the squad's Winter Arc Wall on 31-12-2026. A pick that no longer
 * exists is skipped and the automatic choice fills in.
 */
export const FILM_PICKS = {
  backdrops: {
    intro: "fe0bafee-20ea-4a61-85cd-0636db5eef2e", // Halve Marathon van het Gooi, samen
    checkins: "1bcb7394-4f78-4e2b-b5f9-7bbade3d143b", // Ochtend krachttraining
    steps: "59451efb-890e-4d30-9a28-0e1ccad976ea", // Stappen zetten
    kitchen: "c51de13f-7f8d-47d5-a423-69138901c5c7", // Foccacia maken
    squad: "56135134-f3dd-4d83-95d6-686a9183a052", // Samen in de sportschool
  },
  memories: [
    "15342cc7-1f77-4aba-aa48-7cbd6f34dbd0", // Daphne bij Sportcity
    "5211c3d9-d96f-480d-868f-e1d445af0d86", // #kwarkhalen
    "ba691b65-d85e-42c8-8fbf-6b626f9d096e", // Shotgun met Lynn
    "7a30f288-e343-4916-a54a-5d430780a3e8", // Rondje door de kou
    "0c972ac7-a320-4182-9f33-d537b2e9e6d9", // Even een cheatavondje
    "5a19a9dd-9878-4be7-96a9-8574330ccaa6", // Samen met Daf een biertje
    "bf3984b6-77c0-43a3-9dfc-88781542b7d1", // The Grant Enschede
    "553dfd29-a4f8-4113-b9dd-876de7742221", // Cappu na het lopen
  ],
} as const;

/**
 * Applies the hand-picked photos: picked memories in their set order, picked
 * backdrops per scene; whatever is missing comes from the automatic choice.
 */
export function applyPicks<T extends { id: string }>(
  photos: readonly T[],
  auto: { memories: T[]; backdrops: Partial<Record<BackdropScene, T>> },
  picks: { backdrops: Partial<Record<BackdropScene, string>>; memories: readonly string[] } = FILM_PICKS,
): { memories: T[]; backdrops: Partial<Record<BackdropScene, T>> } {
  const byId = new Map(photos.map((p) => [p.id, p]));
  const pickedMemories = picks.memories.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []));
  const backdrops: Partial<Record<BackdropScene, T>> = { ...auto.backdrops };
  for (const scene of BACKDROP_SCENES) {
    const id = picks.backdrops[scene];
    if (id && byId.has(id)) backdrops[scene] = byId.get(id)!;
  }
  return { memories: pickedMemories.length >= 3 ? pickedMemories : auto.memories, backdrops };
}

/** Scenes that get one of the squad's own Wall photos behind them. */
export const BACKDROP_SCENES = ["intro", "checkins", "steps", "kitchen", "squad"] as const;
export type BackdropScene = (typeof BACKDROP_SCENES)[number];

/**
 * Chooses a Wall photo for each backdrop scene, spread over the challenge:
 * the earliest for the intro, later ones after that. Photos already shown
 * in the memories are used only when there are not enough others.
 */
export function pickBackdrops<T extends { id: string }>(photosOldestFirst: readonly T[], memoryIds: ReadonlySet<string>): Partial<Record<BackdropScene, T>> {
  const others = photosOldestFirst.filter((p) => !memoryIds.has(p.id));
  const pool = others.length >= BACKDROP_SCENES.length ? others : photosOldestFirst;
  const out: Partial<Record<BackdropScene, T>> = {};
  if (pool.length === 0) return out;
  BACKDROP_SCENES.forEach((scene, i) => {
    out[scene] = pool[Math.floor((i * pool.length) / BACKDROP_SCENES.length) % pool.length];
  });
  return out;
}

export interface FilmMember {
  id: string;
  name: string;
  avatarUrl: string | null;
  days: number;
  longestStreak: number;
  topActivity: { emoji: string; label: string } | null;
  crowns: number;
  steps: number;
  /** Own recipes in the Kitchen during the challenge; Baddy's are not counted. */
  recipes: number;
  photos: number;
}

export type AwardKey = "fanatic" | "steps" | "superBadi" | "chef" | "wall";

export interface Award {
  key: AwardKey;
  emoji: string;
  title: string;
  /** What the number means, e.g. "dagen ingecheckt". */
  unit: (n: number) => string;
  /** Everyone with the top value; more than one on a tie. */
  winners: string[];
  /** Every member with their value, highest first. */
  ranking: { id: string; value: number }[];
}

const AWARD_DEFS: { key: AwardKey; emoji: string; title: string; unit: (n: number) => string; value: (m: FilmMember) => number; tiebreak?: (m: FilmMember) => number }[] = [
  { key: "fanatic", emoji: "🔥", title: "Meest fanatiek", unit: (n) => (n === 1 ? "dag ingecheckt" : "dagen ingecheckt"), value: (m) => m.days, tiebreak: (m) => m.longestStreak },
  { key: "steps", emoji: "👟", title: "Meeste stappen", unit: () => "stappen", value: (m) => m.steps },
  { key: "superBadi", emoji: "👑", title: "Vaakst Super Badi", unit: (n) => (n === 1 ? "week" : "weken"), value: (m) => m.crowns },
  { key: "chef", emoji: "🍳", title: "Chef van de squad", unit: (n) => (n === 1 ? "recept gedeeld" : "recepten gedeeld"), value: (m) => m.recipes },
  { key: "wall", emoji: "📸", title: "Ster van de Wall", unit: (n) => (n === 1 ? "foto op de Wall" : "foto's op de Wall"), value: (m) => m.photos },
];

/**
 * The BADI Awards: per category who scored highest, with everyone's real
 * number. A tie gives more winners (for "most fanatic" the longest streak
 * decides first). Categories where nobody scored are left out.
 */
export function computeAwards(members: readonly FilmMember[]): Award[] {
  return AWARD_DEFS.flatMap((def) => {
    const score = (m: FilmMember) => [def.value(m), def.tiebreak?.(m) ?? 0] as const;
    const sorted = [...members].sort((a, b) => score(b)[0] - score(a)[0] || score(b)[1] - score(a)[1]);
    const top = sorted[0];
    if (!top || def.value(top) <= 0) return [];
    const [v, t] = score(top);
    const winners = sorted.filter((m) => score(m)[0] === v && score(m)[1] === t).map((m) => m.id);
    return [{ key: def.key, emoji: def.emoji, title: def.title, unit: def.unit, winners, ranking: sorted.map((m) => ({ id: m.id, value: def.value(m) })) }];
  });
}

export interface FilmData {
  challengeName: string;
  /** Length of the challenge in days. */
  days: number;
  startDate: string;
  endDate: string;
  members: FilmMember[];
  checkinDays: number;
  activeDays: number;
  fullSquadDays: number;
  longestStreak: number;
  steps: number;
  recipes: number;
  photos: number;
  compliments: number;
  prizes: number;
  crownWeeks: number;
  memories: { id: string; url: string; caption: string | null }[];
  /** The squad's own Wall photos behind the scenes; stock photos where none is set. */
  backdrops: Partial<Record<BackdropScene, string>>;
}

export type SceneKey = "intro" | "checkins" | "together" | "steps" | "kitchen" | "squad" | "awards" | "award" | "memories" | "outro";

export interface Scene {
  key: SceneKey;
  /** For an award scene: which award. */
  award?: AwardKey;
  /** Milliseconds before the film moves on; the outro waits for the viewer. */
  ms: number;
}

/** The scenes worth showing for this squad, in order. Scenes without data are left out. */
export function filmScenes(d: FilmData): Scene[] {
  const scenes: Scene[] = [{ key: "intro", ms: 4800 }];
  if (d.checkinDays > 0) scenes.push({ key: "checkins", ms: 5200 });
  if (d.fullSquadDays > 0 || d.longestStreak > 0) scenes.push({ key: "together", ms: 5200 });
  if (d.steps > 0) scenes.push({ key: "steps", ms: 5600 });
  if (d.recipes + d.photos + d.compliments + d.prizes > 0) scenes.push({ key: "kitchen", ms: 5600 });
  if (d.members.length > 0) scenes.push({ key: "squad", ms: 4200 + d.members.length * 700 });
  const awards = computeAwards(d.members);
  if (awards.length > 0) {
    scenes.push({ key: "awards", ms: 3200 });
    for (const a of awards) scenes.push({ key: "award", award: a.key, ms: 5200 });
  }
  if (d.memories.length > 0) scenes.push({ key: "memories", ms: d.memories.length * 2200 });
  scenes.push({ key: "outro", ms: 0 });
  return scenes;
}

/** A stable id for a scene, also when the same kind occurs more than once. */
export function sceneId(s: Scene): string {
  return s.award ? `${s.key}-${s.award}` : s.key;
}
