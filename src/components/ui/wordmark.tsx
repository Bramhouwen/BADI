import { cn } from "@/lib/utils";

/**
 * The BADI wordmark: lowercase, set in the app font, with an optional tagline
 * in small tracked capitals. Text instead of an image, so it stays sharp and
 * follows the palette.
 */
export function Wordmark({
  size = 28,
  tagline,
  light = false,
  className,
}: {
  size?: number;
  tagline?: string;
  light?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex flex-col items-center leading-none", light ? "text-[#fbf7f4]" : "text-ink", className)}>
      <span className="font-sans font-semibold lowercase" style={{ fontSize: size, letterSpacing: "-0.04em" }}>
        badi
      </span>
      {tagline ? (
        <span
          className={cn("mt-[0.45em] font-sans font-medium uppercase", light ? "text-[#fbf7f4]/80" : "text-muted")}
          style={{ fontSize: Math.max(8, Math.round(size * 0.24)), letterSpacing: "0.32em" }}
        >
          {tagline}
        </span>
      ) : null}
    </span>
  );
}
