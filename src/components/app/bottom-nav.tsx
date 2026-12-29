"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { Home, Flame, ChefHat, Dumbbell, Users } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/", label: "Home", icon: Home },
  { href: "/fitness", label: "Beweging", icon: Dumbbell },
  { href: "/checkin", label: "Check-in", icon: Flame },
  { href: "/kitchen", label: "Kitchen", icon: ChefHat },
  { href: "/squad", label: "Squad", icon: Users },
] as const;

/** Hides the bar while a text field has focus so the keyboard never fights the nav. */
function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const isField = (el: EventTarget | null) =>
      el instanceof HTMLElement && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
    const onFocusIn = (e: FocusEvent) => isField(e.target) && setOpen(true);
    const onFocusOut = () => setTimeout(() => setOpen(isField(document.activeElement)), 50);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    return () => {
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
    };
  }, []);
  return open;
}

function NavItems({ pathname, badges }: { pathname: string | null; badges?: Partial<Record<string, ReactNode>> }) {
  return (
    <ul className="flex items-center gap-1 px-2 py-2">
      {items.map(({ href, label, icon: Icon }) => {
        const active = pathname !== null && (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/"));
        return (
          <li key={href} className="flex flex-1 justify-center">
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              aria-label={label}
              title={label}
              className={cn(
                "relative flex h-12 w-12 items-center justify-center rounded-full transition-colors",
                active ? "bg-ink text-paper" : "text-ink hover:bg-blush/70",
              )}
            >
              <Icon className="h-[21px] w-[21px]" strokeWidth={1.5} aria-hidden />
              {!active ? <span className="absolute right-2 top-2">{badges?.[href]}</span> : null}
              <span className="sr-only">{label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Reads the URL at request time; streams in behind Suspense so the shell stays static. */
function ActiveNavItems({ badges }: { badges?: Partial<Record<string, ReactNode>> }) {
  const pathname = usePathname();
  return <NavItems pathname={pathname} badges={badges} />;
}

export function BottomNav({ squadBadge }: { squadBadge?: ReactNode }) {
  const badges = { "/squad": squadBadge };
  const keyboardOpen = useKeyboardOpen();

  return (
    <nav
      aria-label="Hoofdnavigatie"
      className={cn("pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 transition-transform duration-200", keyboardOpen && "translate-y-[140%]")}
      style={{ paddingBottom: "calc(var(--sab) + 8px)" }}
    >
      <div className="frost-light pointer-events-auto w-full max-w-[360px] rounded-full shadow-[0_18px_40px_-20px_rgba(37,37,37,0.45)]">
        <Suspense fallback={<NavItems pathname={null} badges={badges} />}>
          <ActiveNavItems badges={badges} />
        </Suspense>
      </div>
    </nav>
  );
}
