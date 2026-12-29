import Link from "next/link";
import Image from "next/image";
import { EmptyState } from "@/components/ui/empty-state";
import { Camera } from "lucide-react";

export interface InspirationItem {
  kind: "post" | "recipe";
  id: string;
  href: string;
  src: string | null;
  title: string;
  author: string;
}

export function InspirationPreview({ items }: { items: InspirationItem[] }) {
  if (items.length === 0) {
    return <EmptyState icon={Camera} title="Nog niets gedeeld" body="De eerste foto of het eerste recept van jullie squad verschijnt hier." />;
  }
  return (
    <div className="grid grid-cols-2 gap-3">
      {items.map((it) => (
        <Link key={`${it.kind}-${it.id}`} href={it.href} className="group relative aspect-[4/5] overflow-hidden rounded-[24px] bg-blush">
          {it.src ? (
            <Image src={it.src} alt={it.title} fill sizes="(max-width: 512px) 50vw, 240px" className="object-cover transition-transform duration-300 group-hover:scale-[1.03]" unoptimized />
          ) : null}
          <span className="hero-shade absolute inset-0" aria-hidden />
          <span className="absolute left-3 top-3 frost rounded-full px-2.5 py-1 text-[12px] text-paper">{it.kind === "recipe" ? "Recept" : "Foto"}</span>
          <div className="absolute inset-x-0 bottom-0 p-3.5">
            <p className="line-clamp-2 font-display text-[19px] leading-[1.1] text-paper">{it.title}</p>
            <p className="mt-1 text-[12px] text-paper/85">{it.author}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}
