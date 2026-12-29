import Image from "next/image";
import { activityPhoto } from "@/lib/fitness";
import { cn } from "@/lib/utils";

/** Small rounded photo of an activity type, instead of an icon. */
export function ActivityThumb({ type, className }: { type: string; className?: string }) {
  const p = activityPhoto(type);
  return (
    <span className={cn("relative block h-14 w-14 shrink-0 overflow-hidden rounded-[16px] bg-blush", className)} aria-hidden>
      <Image src={p.src} alt="" fill sizes="112px" className="object-cover" style={{ objectPosition: p.position }} />
    </span>
  );
}
