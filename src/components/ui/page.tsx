import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto w-full max-w-lg px-5 pb-6 pt-0.5", className)}>{children}</div>;
}

export function PageTitle({ title, subtitle, back, action }: { title: ReactNode; subtitle?: ReactNode; back?: string; action?: ReactNode }) {
  const heading = (
    <div className="min-w-0">
      <h1 className="font-display text-[36px] leading-[1.05] text-ink">{title}</h1>
      {subtitle ? <p className="mt-1.5 text-[13.5px] leading-snug text-muted">{subtitle}</p> : null}
    </div>
  );
  // Without a back button the action sits next to the title, like the design.
  if (!back) {
    return (
      <div className="mb-5 flex items-end justify-between gap-3">
        {heading}
        {action ? <div className="mb-1 shrink-0">{action}</div> : null}
      </div>
    );
  }
  // With a back button everything shares one line, so the button never floats alone.
  return (
    <div className="mb-5 flex items-start gap-3.5">
      <Link
        href={back}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#e4ddcc] bg-white text-ink hover:bg-blush"
        aria-label="Terug"
      >
        <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={1.6} />
      </Link>
      <div className="min-w-0 flex-1 pt-1">
        <h1 className="text-balance font-display text-[32px] leading-[1.05] text-ink">{title}</h1>
        {subtitle ? <p className="mt-1.5 text-[13.5px] leading-snug text-muted">{subtitle}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

/** Segmented pill tabs ("Alles" / "Mijn favorieten"). */
export function ChipTabs<T extends string>({
  value,
  options,
  onChange,
  hrefFor,
  label,
}: {
  value: T;
  options: { key: T; label: ReactNode }[];
  onChange?: (v: T) => void;
  hrefFor?: (v: T) => string;
  label: string;
}) {
  return (
    <div className="soft flex rounded-full p-1" role="tablist" aria-label={label}>
      {options.map((o) => {
        const active = o.key === value;
        const cls = cn(
          "flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-full px-2 py-2 text-center text-[13px] font-medium transition",
          active ? "bg-white text-ink shadow-sm" : "text-ink/70 hover:text-ink",
        );
        return hrefFor ? (
          <Link key={o.key} role="tab" aria-selected={active} href={hrefFor(o.key)} className={cls}>
            {o.label}
          </Link>
        ) : (
          <button key={o.key} type="button" role="tab" aria-selected={active} onClick={() => onChange?.(o.key)} className={cls}>
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
