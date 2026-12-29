import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton", className)} aria-hidden />;
}

export function PageSkeleton() {
  return (
    <div className="space-y-4 px-4 pt-4">
      <Skeleton className="h-7 w-40" />
      <Skeleton className="h-40 w-full rounded-[20px]" />
      <Skeleton className="h-24 w-full rounded-[20px]" />
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-44 rounded-[20px]" />
        <Skeleton className="h-44 rounded-[20px]" />
      </div>
    </div>
  );
}

/** Placeholder for pages that open with a full-bleed photo, so nothing jumps when it arrives. */
export function HeroSkeleton() {
  return (
    <div className="mx-auto w-full max-w-lg">
      <div data-hero className="relative z-[35]">
        <Skeleton className="w-full !rounded-none !rounded-b-[44px] h-[calc(var(--sat)+340px)]" />
      </div>
      <div className="space-y-4 px-5 pt-6">
        <Skeleton className="h-24 w-full rounded-[24px]" />
        <Skeleton className="h-24 w-full rounded-[24px]" />
      </div>
    </div>
  );
}
