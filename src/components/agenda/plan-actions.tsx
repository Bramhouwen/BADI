"use client";

import { useOptimistic, useTransition } from "react";
import { Check, Trash2 } from "lucide-react";
import { deletePlan, setJoined } from "@/app/actions/agenda";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

/** "Doe mee" on someone else's shared plan; tap again to step out. */
export function JoinButton({ planId, joined, dark = false }: { planId: string; joined: boolean; dark?: boolean }) {
  const [pending, start] = useTransition();
  const [opt, setOpt] = useOptimistic(joined, (_p: boolean, next: boolean) => next);
  const toast = useToast();
  return (
    <button
      type="button"
      disabled={pending}
      aria-pressed={opt}
      onClick={() =>
        start(async () => {
          setOpt(!opt);
          const res = await setJoined(planId, !opt);
          if (!res.ok) toast(res.error, "error");
        })
      }
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-1 rounded-full px-3.5 text-[12.5px] font-medium transition disabled:opacity-60",
        opt ? (dark ? "bg-paper/20 text-paper" : "bg-blush text-ink") : dark ? "bg-paper text-ink" : "bg-ink text-paper",
      )}
    >
      {opt ? <Check className="h-3.5 w-3.5" strokeWidth={2} aria-hidden /> : null}
      {opt ? "Je doet mee" : "Doe mee"}
    </button>
  );
}

/** Remove your own plan, after a second tap to confirm. */
export function DeletePlanButton({ planId }: { planId: string }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <button
      type="button"
      disabled={pending}
      aria-label="Verwijder uit de agenda"
      onClick={() => {
        if (!window.confirm("Deze activiteit uit de agenda halen?")) return;
        start(async () => {
          const res = await deletePlan(planId);
          if (!res.ok) toast(res.error, "error");
        });
      }}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-blush disabled:opacity-60"
    >
      <Trash2 className="h-4 w-4" strokeWidth={1.6} aria-hidden />
    </button>
  );
}
