import { AppHeader } from "@/components/app/header";
import { Suspense } from "react";
import { BottomNav } from "@/components/app/bottom-nav";
import { SquadUnreadDot } from "@/components/app/squad-unread";
import { PresenceJoin } from "@/components/app/presence";
import { HideOnChat } from "@/components/app/hide-on-chat";
import { MessageSpriteJoin } from "@/components/sprite/message-sprite-join";
import { CelebrationsJoin } from "@/components/sprite/celebrations-join";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="status-strip" aria-hidden />
      <HideOnChat>
        <AppHeader />
      </HideOnChat>
      <main className="flex-1" style={{ paddingBottom: "calc(var(--nav-h) + var(--sab) + 20px)" }}>
        {children}
      </main>
      {/* Baddy lives in the pages themselves (Home, Squad, Kitchen); no floating bubble over the content. */}
      <Suspense fallback={null}>
        <PresenceJoin />
      </Suspense>
      <Suspense fallback={null}>
        <MessageSpriteJoin />
      </Suspense>
      <Suspense fallback={null}>
        <CelebrationsJoin />
      </Suspense>
      <HideOnChat>
        <BottomNav
          squadBadge={
            <Suspense fallback={null}>
              <SquadUnreadDot />
            </Suspense>
          }
        />
      </HideOnChat>
    </div>
  );
}
