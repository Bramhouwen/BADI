import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Lifestyle page opener: a rounded photo with a soft umber shade, an optional
 * back button and actions on frosted glass, and the page title over the photo.
 * Content that should overlap the bottom edge goes in `children`.
 */
export function PhotoHero({
  src,
  position = "50% 50%",
  eyebrow,
  title,
  back,
  actions,
  height = 260,
  children,
  className,
}: {
  src: string;
  position?: string;
  eyebrow?: ReactNode;
  title: ReactNode;
  back?: string;
  actions?: ReactNode;
  height?: number;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("relative", className)}>
      <div className="relative overflow-hidden rounded-[30px] bg-ink" style={{ height }}>
        <Image src={src} alt="" fill priority sizes="(max-width: 512px) 100vw, 512px" className="object-cover" style={{ objectPosition: position }} />
        <span className="absolute inset-0 bg-gradient-to-b from-[#252525]/55 via-[#252525]/5 to-[#252525]/80" aria-hidden />
        <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2">
          {back ? (
            <Link href={back} aria-label="Terug" className="frost flex h-11 w-11 items-center justify-center rounded-full text-paper">
              <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={1.6} />
            </Link>
          ) : (
            <span />
          )}
          {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
        </div>
        <div className={cn("absolute inset-x-5", children ? "bottom-14" : "bottom-5")}>
          {eyebrow ? <p className="text-[12.5px] tracking-[0.04em] text-paper/90 [text-shadow:0_1px_10px_rgba(37,37,37,0.5)]">{eyebrow}</p> : null}
          <h1 className="mt-0.5 font-display text-[34px] leading-[1.02] text-paper [text-shadow:0_1px_14px_rgba(37,37,37,0.45)]">{title}</h1>
        </div>
      </div>
      {children ? <div className="relative -mt-10 px-2">{children}</div> : null}
    </section>
  );
}

/** Small frosted round button for the top of a PhotoHero. */
export function HeroButton({ href, label, children, badge }: { href: string; label: string; children: ReactNode; badge?: boolean }) {
  return (
    <Link href={href} aria-label={label} className="frost relative flex h-11 w-11 items-center justify-center rounded-full text-paper">
      {children}
      {badge ? <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-danger ring-2 ring-paper/80" aria-hidden /> : null}
    </Link>
  );
}
