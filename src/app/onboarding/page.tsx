import { Suspense } from "react";
import Image from "next/image";
import { Wordmark } from "@/components/ui/wordmark";
import { redirect } from "next/navigation";
import { getContext, requireUser } from "@/lib/data";
import { PageSkeleton } from "@/components/ui/skeleton";
import { OnboardingForms } from "./onboarding-forms";
import { DEFAULT_CHALLENGE } from "@/lib/constants";
import { formatDateNl } from "@/lib/dates";

export const metadata = { title: "Welkom" };

async function Content() {
  await requireUser();
  const ctx = await getContext();
  if (ctx) redirect("/");
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col px-5 pb-10" style={{ paddingTop: "calc(var(--sat) + 16px)" }}>
      <div className="mb-8 text-center">
        <div className="relative mb-7 h-[240px] w-full overflow-hidden rounded-[30px] bg-ink">
          <Image src="/photos/leven/squad.jpg" alt="" fill priority sizes="(max-width: 384px) 100vw, 384px" className="object-cover object-[50%_40%]" />
          <span className="absolute inset-0 bg-gradient-to-b from-[#252525]/30 to-[#252525]/60" aria-hidden />
          <Wordmark size={48} tagline="samen naar de eindstreep" light className="absolute inset-x-0 bottom-6" />
        </div>
        <h1 className="font-display text-[36px] leading-tight text-ink">Welkom bij BADI</h1>
        <p className="mt-2 text-sm text-muted">
          Je bent ingelogd, maar zit nog niet in een squad. Start een nieuwe challenge of gebruik de uitnodigingslink van je vrienden.
        </p>
      </div>
      <OnboardingForms
        challengeLabel={`${formatDateNl(DEFAULT_CHALLENGE.start_date, { day: "numeric", month: "long" })} t/m ${formatDateNl(DEFAULT_CHALLENGE.end_date, { day: "numeric", month: "long", year: "numeric" })}`}
      />
      <form action="/auth/signout" method="post" className="mt-10 text-center">
        <button type="submit" className="text-sm text-muted underline-offset-4 hover:underline">
          Uitloggen
        </button>
      </form>
    </main>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content />
    </Suspense>
  );
}
