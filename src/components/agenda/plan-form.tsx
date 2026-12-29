"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { createPlan } from "@/app/actions/agenda";
import { PLAN_DURATIONS, PLAN_TYPES } from "@/lib/agenda";
import type { ActivityType } from "@/lib/fitness";
import { Input, Label, ErrorText } from "@/components/ui/field";
import { Avatar } from "@/components/ui/avatar";
import { cn, firstName } from "@/lib/utils";

type Member = { id: string; name: string; avatar: string | null };

/** Plan a moment of movement: what, when, how long, and with whom. */
export function PlanForm({ defaultDate, members }: { defaultDate: string; members: Member[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [type, setType] = useState<ActivityType>(PLAN_TYPES[0].key);
  const [date, setDate] = useState(defaultDate);
  const [time, setTime] = useState("");
  const [duration, setDuration] = useState(45);
  const [shared, setShared] = useState(true);
  const [invite, setInvite] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const toggleInvite = (id: string) => setInvite((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const res = await createPlan({ activity_type: type, plan_date: date, start_time: time, duration_minutes: duration, shared, invite: shared ? invite : [] });
          if (!res.ok) {
            setError(res.error);
            return;
          }
          router.push(`/fitness/agenda?dag=${res.data?.date ?? date}`);
        });
      }}
    >
      <fieldset>
        <legend className="mb-2.5 px-0.5 text-[13px] text-muted">Wat ga je doen?</legend>
        <div className="grid grid-cols-3 gap-2">
          {PLAN_TYPES.map((t) => {
            const active = t.key === type;
            return (
              <button
                key={t.key}
                type="button"
                aria-pressed={active}
                onClick={() => setType(t.key)}
                className={cn("relative h-[84px] overflow-hidden rounded-[18px] text-left transition", active ? "ring-2 ring-ink ring-offset-2 ring-offset-paper" : "opacity-90")}
              >
                <Image src={t.photo} alt="" fill sizes="120px" className="object-cover" style={{ objectPosition: t.position }} />
                <span className="absolute inset-0 bg-gradient-to-t from-[#252525]/80 to-transparent" aria-hidden />
                <span className="absolute bottom-2 left-2.5 text-[13px] font-medium text-paper">{t.label}</span>
                {active ? (
                  <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-paper text-ink">
                    <Check className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden />
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <Label htmlFor="plan-date">Wanneer</Label>
          <Input id="plan-date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="plan-time">Hoe laat (optioneel)</Label>
          <Input id="plan-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </div>
      </div>

      <fieldset>
        <legend className="mb-2.5 px-0.5 text-[13px] text-muted">Hoe lang</legend>
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
          {PLAN_DURATIONS.map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={duration === m}
              onClick={() => setDuration(m)}
              className={cn("h-10 shrink-0 rounded-full px-4 text-[13.5px] font-medium transition", duration === m ? "bg-ink text-paper" : "glass text-ink")}
            >
              {m} min
            </button>
          ))}
        </div>
      </fieldset>

      <div className="glass space-y-4 rounded-[24px] p-4">
        <label className="flex items-center justify-between gap-3">
          <span>
            <span className="block text-[14.5px] font-medium text-text">Zichtbaar voor de squad</span>
            <span className="block text-[12.5px] text-muted">Dan zien ze het in hun agenda en kunnen ze meedoen.</span>
          </span>
          <input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} className="peer sr-only" />
          <span aria-hidden className={cn("relative h-7 w-12 shrink-0 rounded-full transition", shared ? "bg-ink" : "bg-blush-2")}>
            <span className={cn("absolute top-1 h-5 w-5 rounded-full bg-paper transition-all", shared ? "left-6" : "left-1")} />
          </span>
        </label>

        {shared && members.length > 0 ? (
          <fieldset>
            <legend className="mb-2 text-[13px] text-muted">Nodig iemand uit</legend>
            <div className="flex gap-3">
              {members.map((m) => {
                const on = invite.includes(m.id);
                return (
                  <button key={m.id} type="button" aria-pressed={on} onClick={() => toggleInvite(m.id)} className="flex flex-col items-center gap-1">
                    <span className={cn("rounded-full p-[3px] transition", on ? "ring-2 ring-ink" : "ring-1 ring-blush")}>
                      <Avatar name={m.name} src={m.avatar} size="md" className="h-12 w-12 ring-0" />
                    </span>
                    <span className={cn("text-[12px]", on ? "font-medium text-ink" : "text-muted")}>{firstName(m.name)}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        ) : null}
      </div>

      {error ? <ErrorText>{error}</ErrorText> : null}

      <button type="submit" disabled={pending} className="espresso flex h-14 w-full items-center justify-center rounded-full text-[15.5px] font-medium disabled:opacity-60">
        {pending ? "Bezig…" : "In de agenda zetten"}
      </button>
    </form>
  );
}
