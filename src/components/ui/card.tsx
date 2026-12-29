import * as React from "react";
import { cn } from "@/lib/utils";

type Variant = "glass" | "tile" | "dark" | "blush" | "sage";

const variants: Record<Variant, string> = {
  glass: "glass text-text",
  tile: "tile",
  dark: "espresso",
  blush: "bg-sand text-text shadow-[0_10px_30px_-22px_rgba(79,69,62,0.35)]",
  sage: "bg-sage-card text-text shadow-[0_10px_30px_-22px_rgba(79,69,62,0.35)]",
};

export function Card({
  className,
  elevated,
  variant,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { elevated?: boolean; variant?: Variant }) {
  const v: Variant = variant ?? (elevated ? "tile" : "glass");
  return <div className={cn("rounded-[22px] p-4", variants[v], className)} {...props} />;
}

export function SectionTitle({ children, action, className }: { children: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("mb-2.5 flex items-end justify-between gap-4 px-0.5", className)}>
      <h2 className="font-display text-[24px] leading-tight text-ink">{children}</h2>
      {action ? <div className="shrink-0 whitespace-nowrap pb-0.5">{action}</div> : null}
    </div>
  );
}

/** Small rounded status badge, like "Good" or "Average" in the reference. */
export function Badge({ children, tone = "ink", className }: { children: React.ReactNode; tone?: "ink" | "ice" | "warm" | "gold" | "success"; className?: string }) {
  const tones = {
    ink: "soft",
    ice: "bg-water/30 text-ink",
    warm: "bg-warm/30 text-ink",
    gold: "bg-gold/30 text-ink",
    success: "bg-sage/30 text-ink",
  };
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-1 text-[12px] font-medium", tones[tone], className)}>{children}</span>;
}
