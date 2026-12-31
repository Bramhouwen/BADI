import { describe, expect, it } from "vitest";
import { FILM, FILM_PATH, applyPicks, computeAwards, filmScenes, marathonsIn, pickBackdrops, sceneId, stepsToKm, sumSteps, type FilmData, type FilmMember } from "@/lib/wrapped-film";
import { extractAppLinks } from "@/lib/app-links";

const base: FilmData = {
  challengeName: "Winter Arc 2026",
  days: 61,
  startDate: "2026-11-01",
  endDate: "2026-12-31",
  members: [{ id: "a", name: "Anne", avatarUrl: null, days: 40, longestStreak: 10, topActivity: null, crowns: 0, steps: 0, recipes: 0, photos: 0 }],
  checkinDays: 40,
  activeDays: 40,
  fullSquadDays: 0,
  longestStreak: 0,
  steps: 0,
  recipes: 0,
  photos: 0,
  compliments: 0,
  prizes: 0,
  crownWeeks: 0,
  memories: [],
  backdrops: {},
};

describe("wrapped film", () => {
  it("converts steps to approximate km and whole marathons", () => {
    expect(stepsToKm(0)).toBe(0);
    expect(stepsToKm(100_000)).toBe(75);
    expect(marathonsIn(42)).toBe(0);
    expect(marathonsIn(130)).toBe(3);
  });

  it("sums steps inside the period only", () => {
    const rows = [
      { log_date: "2026-10-31", steps: 5000 },
      { log_date: "2026-11-01", steps: 1000 },
      { log_date: "2026-12-31", steps: 2000 },
      { log_date: "2027-01-01", steps: 9000 },
    ];
    expect(sumSteps(rows, "2026-11-01", "2026-12-31")).toBe(3000);
  });

  it("leaves out scenes without data and always ends on the outro", () => {
    const ids = filmScenes(base).map(sceneId);
    expect(ids).toEqual(["intro", "checkins", "squad", "awards", "award-fanatic", "outro"]);
    const full = filmScenes({ ...base, fullSquadDays: 3, steps: 10, recipes: 1, prizes: 1, memories: [{ id: "p", url: "x", caption: null }] }).map(sceneId);
    expect(full).toEqual(["intro", "checkins", "together", "steps", "kitchen", "squad", "awards", "award-fanatic", "memories", "outro"]);
  });

  it("turns the film path in Baddy's message into a chat button", () => {
    const { text, links } = extractAppLinks(FILM.chat);
    expect(links).toEqual([{ href: FILM_PATH, label: "Bekijk de film" }]);
    expect(text).not.toContain("/wrapped");
  });

  it("has no em-dashes in the copy", () => {
    expect(`${FILM.chat}${FILM.push.title}${FILM.push.body}`).not.toMatch(/\u2014/);
  });
});

describe("chat list preview", () => {
  it("leaves app paths out of the preview line", async () => {
    const { previewLine } = await import("@/lib/conversations");
    const line = previewLine({ user_id: "baddy", body: FILM.chat, attachment_type: null, attachment_name: null, is_coach: true }, "me", () => "x", true, null);
    expect(line).toBe("Baddy: 🎬 De Winter Arc-film staat klaar. 61 dagen van jullie vieren, met de BADI Awards.");
  });
});

describe("film backdrops", () => {
  const photos = Array.from({ length: 12 }, (_, i) => ({ id: `p${i}` }));

  it("uses photos that are not in the memories, earliest for the intro", () => {
    const memories = new Set(["p0", "p2", "p4", "p6", "p8", "p10"]);
    const picked = pickBackdrops(photos, memories);
    expect(picked.intro?.id).toBe("p1");
    for (const p of Object.values(picked)) expect(memories.has(p!.id)).toBe(false);
    expect(new Set(Object.values(picked).map((p) => p!.id)).size).toBe(5);
  });

  it("falls back to all photos when there are too few others, and to none without photos", () => {
    const few = photos.slice(0, 3);
    const picked = pickBackdrops(few, new Set(["p0", "p1"]));
    expect(Object.keys(picked)).toHaveLength(5);
    expect(pickBackdrops([], new Set())).toEqual({});
  });
});

describe("BADI Awards", () => {
  const m = (id: string, o: Partial<FilmMember>): FilmMember => ({ id, name: id, avatarUrl: null, days: 0, longestStreak: 0, topActivity: null, crowns: 0, steps: 0, recipes: 0, photos: 0, ...o });

  it("gives each award to the highest real number, with everyone ranked", () => {
    const awards = computeAwards([m("anne", { days: 50, steps: 300_000, recipes: 2 }), m("bram", { days: 45, steps: 410_000, crowns: 3, photos: 9 }), m("irene", { days: 58, recipes: 6 })]);
    const winner = Object.fromEntries(awards.map((a) => [a.key, a.winners]));
    expect(winner).toEqual({ fanatic: ["irene"], steps: ["bram"], superBadi: ["bram"], chef: ["irene"], wall: ["bram"] });
    expect(awards.find((a) => a.key === "steps")!.ranking.map((r) => r.value)).toEqual([410_000, 300_000, 0]);
  });

  it("lets the longest streak decide a tie in check-in days, and shares other ties", () => {
    const awards = computeAwards([m("a", { days: 50, longestStreak: 20, photos: 4 }), m("b", { days: 50, longestStreak: 30, photos: 4 })]);
    expect(awards.find((a) => a.key === "fanatic")!.winners).toEqual(["b"]);
    expect(awards.find((a) => a.key === "wall")!.winners).toEqual(["a", "b"]);
  });

  it("leaves out awards nobody scored on", () => {
    expect(computeAwards([m("a", { days: 3 })]).map((a) => a.key)).toEqual(["fanatic"]);
    expect(computeAwards([])).toEqual([]);
  });
});

describe("hand-picked film photos", () => {
  const photos = Array.from({ length: 10 }, (_, i) => ({ id: `p${i}` }));
  const auto = { memories: [photos[0], photos[1], photos[2]], backdrops: { intro: photos[3], steps: photos[4] } };

  it("uses picked photos where they exist and keeps the automatic choice elsewhere", () => {
    const out = applyPicks(photos, auto, { backdrops: { intro: "p9", kitchen: "gone" }, memories: ["p7", "p8", "p6", "gone"] });
    expect(out.backdrops.intro?.id).toBe("p9");
    expect(out.backdrops.steps?.id).toBe("p4");
    expect(out.backdrops.kitchen).toBeUndefined();
    expect(out.memories.map((p) => p.id)).toEqual(["p7", "p8", "p6"]);
  });

  it("falls back to the automatic memories when fewer than three picks remain", () => {
    expect(applyPicks(photos, auto, { backdrops: {}, memories: ["p7", "gone"] }).memories.map((p) => p.id)).toEqual(["p0", "p1", "p2"]);
  });
});
