import Image from "next/image";
import Link from "next/link";
import { Play } from "lucide-react";

/** Home card for the squad's Winter Arc film, shown once the admin sent it. */
export function FilmCard({ href }: { href: string }) {
  return (
    <Link href={href} className="relative block overflow-hidden rounded-[26px] bg-ink text-paper shadow-glow">
      <Image src="/photos/leven/winter.jpg" alt="" fill sizes="(max-width: 512px) 100vw, 512px" className="object-cover object-[50%_70%]" />
      <span className="absolute inset-0 bg-[linear-gradient(90deg,rgba(47,40,37,0.88)_0%,rgba(47,40,37,0.55)_60%,rgba(47,40,37,0.25)_100%)]" aria-hidden />
      <div className="relative flex items-center gap-4 p-5">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-medium uppercase tracking-[0.28em] text-paper/75">Winter Arc-film</p>
          <p className="mt-1.5 font-display text-[26px] leading-tight">Jullie film staat klaar.</p>
          <p className="mt-1 text-[13px] text-paper/80">61 dagen samen, met de BADI Awards.</p>
        </div>
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-paper text-ink">
          <Play className="ml-0.5 h-6 w-6" fill="currentColor" strokeWidth={0} />
        </span>
      </div>
    </Link>
  );
}
