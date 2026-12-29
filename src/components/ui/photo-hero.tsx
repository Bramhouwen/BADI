import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Suspense, type ReactNode } from "react";
import { HeroAvatar, HeroStatus } from "@/components/app/hero-status";
import { cn } from "@/lib/utils";

/**
 * Full-bleed page opener: the photo runs edge to edge and up under the status
 * bar, with only the bottom corners rounded. While one is on screen the normal
 * app header is hidden (see [data-hero] in globals.css), so the top row carries
 * the back button, or your photo and the notifications on the main tabs.
 * `children` overlaps the bottom edge of the photo.
 */
export function PhotoHero({
  src,
  position = "50% 50%",
  eyebrow,
  title,
  subtitle,
  back,
  actions,
  center,
  height = 340,
  unoptimized,
  align = "left",
  children,
  className,
}: {
  src: string;
  position?: string;
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  back?: string;
  actions?: ReactNode;
  /** Between the two ends of the top row, like the date on Home. */
  center?: ReactNode;
  /** Height below the status bar. */
  height?: number;
  unoptimized?: boolean;
  align?: "left" | "center";
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section data-hero className={cn("relative z-[35] -mx-5 -mt-0.5", className)}>
      <div className="relative overflow-hidden rounded-b-[44px] bg-ink" style={{ height: `calc(var(--sat) + ${height}px)` }}>
        <Image src={src} alt="" fill priority sizes="(max-width: 512px) 100vw, 512px" className="object-cover" style={{ objectPosition: position }} unoptimized={unoptimized} />
        <span className="hero-shade absolute inset-0" aria-hidden />
        <HeroTop back={back} actions={actions} center={center} />
        <div className={cn("absolute inset-x-5", align === "center" && "text-center", children ? "bottom-[72px]" : "bottom-7")}>
          {eyebrow ? <p className="text-[13px] text-paper/95">{eyebrow}</p> : null}
          <h1 className={cn("mt-0.5 text-balance font-display text-paper", align === "center" ? "text-[clamp(30px,8.9vw,35px)]" : "text-[clamp(33px,10vw,39px)]", "leading-[1.02]")}>{title}</h1>
          {subtitle ? <div className="mt-1.5 text-[13.5px] leading-snug text-paper/95">{subtitle}</div> : null}
        </div>
      </div>
      {children ? <div className="relative -mt-12 px-5">{children}</div> : null}
    </section>
  );
}

/** Top row over a full-bleed photo. */
export function HeroTop({ back, actions, center }: { back?: string; actions?: ReactNode; center?: ReactNode }) {
  return (
    <div className="absolute inset-x-5 z-10 flex items-center justify-between gap-3" style={{ top: "calc(var(--sat) + 14px)" }}>
      {back ? (
        <Link href={back} aria-label="Terug" className="frost flex h-11 w-11 items-center justify-center rounded-full text-paper">
          <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={1.6} />
        </Link>
      ) : (
        <Suspense fallback={<span className="frost h-11 w-11 rounded-full" />}>
          <HeroAvatar />
        </Suspense>
      )}
      {center ? <p className="min-w-0 truncate text-[14px] font-medium text-paper">{center}</p> : null}
      {actions ? (
        <div className="flex items-center gap-2">{actions}</div>
      ) : back ? null : (
        <Suspense fallback={<span className="frost h-11 w-11 rounded-full" />}>
          <HeroStatus />
        </Suspense>
      )}
    </div>
  );
}

/** Small frosted round button for the top of a PhotoHero. */
export function HeroButton({ href, label, children, badge }: { href: string; label: string; children: ReactNode; badge?: boolean }) {
  return (
    <Link href={href} aria-label={label} className="frost relative flex h-11 w-11 items-center justify-center rounded-full text-paper">
      {children}
      {badge ? <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-[#c5b49d] ring-2 ring-[#443a35]/60" aria-hidden /> : null}
    </Link>
  );
}
