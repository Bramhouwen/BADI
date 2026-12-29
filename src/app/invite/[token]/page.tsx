import { Suspense } from "react";
import { Wordmark } from "@/components/ui/wordmark";
import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getContext } from "@/lib/data";
import { PageSkeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { friendlyError } from "@/lib/errors";
import { AcceptInviteButton } from "./accept-button";

export const metadata = { title: "Uitnodiging" };

async function Content({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const supabase = await createClient();
  const [{ data: preview }, { data: auth }] = await Promise.all([
    supabase.rpc("preview_invitation", { p_token: token }).maybeSingle(),
    supabase.auth.getUser(),
  ]);
  const user = auth.user;
  const info = preview as { challenge_name: string | null; inviter_name: string | null; valid: boolean; reason: string | null } | null;
  const ctx = user ? await getContext() : null;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col items-center justify-center px-5 text-center" style={{ paddingTop: "var(--sat)" }}>
      <div className="relative mb-8 h-[300px] w-full overflow-hidden rounded-[30px] bg-ink">
        <Image src="/photos/leven/squad.jpg" alt="" fill priority sizes="(max-width: 384px) 100vw, 384px" className="object-cover object-[50%_40%]" />
        <span className="absolute inset-0 bg-gradient-to-b from-[#252525]/30 to-[#252525]/60" aria-hidden />
        <Wordmark size={52} tagline="samen naar de eindstreep" light className="absolute inset-x-0 bottom-7" />
      </div>
      {!info || !info.challenge_name ? (
        <>
          <h1 className="text-balance font-display text-[34px] leading-[1.05] text-ink">Deze uitnodiging bestaat niet</h1>
          <p className="mt-2 text-sm text-muted">Vraag de beheerder om een nieuwe link.</p>
        </>
      ) : !info.valid ? (
        <>
          <h1 className="text-balance font-display text-[34px] leading-[1.05] text-ink">Deze link werkt niet meer</h1>
          <p className="mt-2 text-sm text-muted">{friendlyError(info.reason ?? "INVITE_INVALID")}</p>
        </>
      ) : ctx ? (
        <>
          <h1 className="text-balance font-display text-[34px] leading-[1.05] text-ink">Je zit al in een squad</h1>
          <p className="mt-2 text-sm text-muted">Je bent al lid van {ctx.challenge.name}. Eén challenge per persoon.</p>
          <Link href="/" className="mt-6">
            <Button>Naar de app</Button>
          </Link>
        </>
      ) : (
        <>
          <p className="text-[13px] text-muted">Uitnodiging</p>
          <h1 className="mt-2 text-balance font-display text-[34px] leading-[1.05] text-ink">{info.inviter_name} nodigt je uit voor {info.challenge_name}</h1>
          <p className="mt-2 text-sm text-muted">
            Vier vrienden, één marathon. Samen naar de eindstreep.
          </p>
          {user ? (
            <AcceptInviteButton token={token} />
          ) : (
            <div className="mt-6 flex w-full flex-col gap-2">
              <Link href={`/login?next=${encodeURIComponent(`/invite/${token}`)}`}>
                <Button size="lg" className="w-full">
                  Log in of maak een account
                </Button>
              </Link>
              <p className="text-xs text-muted">Na het inloggen kom je hier terug om de uitnodiging te accepteren.</p>
            </div>
          )}
        </>
      )}
    </main>
  );
}

export default function InvitePage({ params }: PageProps<"/invite/[token]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}
