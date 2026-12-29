import { cn } from "@/lib/utils";

/** Minimal bar chart in brand colours; labels under the bars. */
export function Bars({ data, unit, highlightLast = true }: { data: { label: string; value: number }[]; unit?: string; highlightLast?: boolean }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="flex gap-1.5">
      {data.map((d, i) => {
        const last = highlightLast && i === data.length - 1;
        const h = d.value > 0 ? Math.max(6, Math.round((d.value / max) * 100)) : 0;
        return (
          <div key={d.label + i} className="flex min-w-0 flex-1 flex-col items-center" aria-label={`${d.label}: ${d.value.toLocaleString("nl-NL")}${unit ? " " + unit : ""}`} role="img">
            <span className={cn("h-5 text-[12px] leading-5", last ? "font-medium text-ink" : "text-muted")}>{d.value > 0 ? d.value.toLocaleString("nl-NL") : ""}</span>
            <span className="flex h-24 w-full max-w-[22px] items-end overflow-hidden rounded-full bg-tile-2">
              <span className={cn("block w-full rounded-full", last ? "bg-ink" : "bg-ice")} style={{ height: `${h}%` }} />
            </span>
            <span className={cn("mt-1.5 whitespace-nowrap text-[11px]", last ? "text-ink" : "text-muted")}>{d.label}</span>
          </div>
        );
      })}
    </div>
  );
}

/** Minimal line chart as inline SVG. Values are plotted in order; lower is better when `invert`. */
export function Line({ points, formatY, invert = false }: { points: { label: string; value: number }[]; formatY: (v: number) => string; invert?: boolean }) {
  if (points.length === 0) return null;
  const w = 320;
  const h = 120;
  const pad = 14;
  const vals = points.map((p) => p.value);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const span = max - min || 1;
  const x = (i: number) => (points.length === 1 ? w / 2 : pad + (i * (w - pad * 2)) / (points.length - 1));
  const y = (v: number) => {
    const t = (v - min) / span;
    return invert ? pad + t * (h - pad * 2) : h - pad - t * (h - pad * 2);
  };
  const d = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join(" ");
  const last = points[points.length - 1];
  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-32 w-full" role="img" aria-label="Verloop">
        <path d={d} fill="none" stroke="var(--sage)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {points.map((p, i) => (
          <circle key={i} cx={x(i)} cy={y(p.value)} r={i === points.length - 1 ? 4.5 : 3} fill={i === points.length - 1 ? "var(--ink)" : "#ffffff"} stroke="var(--sage)" strokeWidth="2" />
        ))}
      </svg>
      <div className="flex justify-between text-[12px] text-muted">
        <span>{points[0].label}</span>
        <span className="font-medium text-text">Laatste: {formatY(last.value)}</span>
        <span>{last.label}</span>
      </div>
    </div>
  );
}
