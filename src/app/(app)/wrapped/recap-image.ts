import type { GroupWrapped, PersonalWrapped, SeasonStats } from "@/lib/wrapped";

/** Draws a 1080x1920 personal recap card on a canvas and returns a PNG blob. */
export async function renderRecapImage({
  name,
  challengeName,
  personal,
  group,
  season,
}: {
  name: string;
  challengeName: string;
  personal: PersonalWrapped;
  group: GroupWrapped;
  season: SeasonStats & { workouts: number; crowns: number };
}): Promise<Blob> {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas niet beschikbaar");

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#5e534c");
  bg.addColorStop(1, "#2f2825");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W / 2, 300, 50, W / 2, 300, 700);
  glow.addColorStop(0, "rgba(228,221,204,0.20)");
  glow.addColorStop(1, "rgba(228,221,204,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Soft snowflakes.
  ctx.fillStyle = "rgba(248,244,238,0.10)";
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 60; i++) {
    ctx.beginPath();
    ctx.arc(rnd() * W, rnd() * H, 2 + rnd() * 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // The app's own typefaces; next/font exposes their generated names as variables.
  const css = getComputedStyle(document.documentElement);
  const sans = css.getPropertyValue("--font-outfit").trim() || "system-ui";
  const serif = css.getPropertyValue("--font-instrument").trim() || "Georgia";
  await document.fonts.ready;
  const font = (weight: number, size: number) =>
    weight >= 700 ? `400 ${Math.round(size * 1.18)}px ${serif}, Georgia, serif` : `${Math.min(weight, 500)} ${size}px ${sans}, system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillStyle = "#e4ddcc";
  ctx.font = font(500, 34);
  ctx.fillText("Winter Arc Wrapped", W / 2, 220);

  ctx.fillStyle = "#f8f4ee";
  ctx.font = font(800, 96);
  ctx.fillText(name, W / 2, 360);
  ctx.fillStyle = "#d3c7b5";
  ctx.font = font(500, 36);
  ctx.fillText(challengeName, W / 2, 420);

  const card = (y: number, h: number) => {
    ctx.fillStyle = "rgba(248,244,238,0.09)";
    roundRect(ctx, 90, y, W - 180, h, 40);
    ctx.fill();
    ctx.strokeStyle = "rgba(248,244,238,0.28)";
    ctx.lineWidth = 3;
    ctx.stroke();
  };

  card(520, 500);
  const stats: [string, string, string][] = [
    [String(personal.totalDays), "dagen", "#f8f4ee"],
    [String(personal.longestStreak), "langste streak", "#f8f4ee"],
    [String(personal.complimentsReceived), "complimenten", "#e4ddcc"],
  ];
  stats.forEach(([v, l, c], i) => {
    const x = 90 + ((W - 180) / 3) * (i + 0.5);
    ctx.fillStyle = c;
    ctx.font = font(500, 104);
    ctx.fillText(v, x, 700);
    ctx.fillStyle = "#d3c7b5";
    ctx.font = font(500, 30);
    ctx.fillText(l, x, 760);
  });
  ctx.fillStyle = "#e4ddcc";
  ctx.font = font(600, 34);
  ctx.fillText(
    personal.topActivity ? `Vaakst gekozen: ${personal.topActivity.emoji} ${personal.topActivity.label}` : "Show up for yourself.",
    W / 2,
    870,
  );
  const nl = (n: number) => new Intl.NumberFormat("nl-NL").format(n);
  ctx.fillStyle = "#f8f4ee";
  ctx.font = font(600, 34);
  const crown = season.crowns > 0 ? ` · ${season.crowns}x Super Badi` : "";
  ctx.fillText(`${nl(season.points)} punten · ${nl(season.steps)} stappen · ${season.workouts} workouts${crown}`, W / 2, 940, W - 240);

  card(1060, 300);
  ctx.fillStyle = "#d3c7b5";
  ctx.font = font(600, 28);
  ctx.fillText("Samen met de squad", W / 2, 1130);
  ctx.fillStyle = "#f8f4ee";
  ctx.font = font(500, 36);
  ctx.fillText(`${group.totalCheckinDays} check-in dagen · ${group.totalPhotos} foto's · ${group.totalRecipes} recepten`, W / 2, 1210);
  ctx.font = font(500, 34);
  ctx.fillStyle = "#d3c7b5";
  ctx.fillText(`${group.fullSquadDays} dagen met de hele squad actief`, W / 2, 1275);

  ctx.fillStyle = "#f8f4ee";
  ctx.font = font(800, 64);
  ctx.fillText("We showed up.", W / 2, 1480);
  ctx.fillText("We grew together.", W / 2, 1560);
  ctx.fillStyle = "#e4ddcc";
  ctx.fillText("This was our Winter Arc.", W / 2, 1640);

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("export failed"))), "image/png"));
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
