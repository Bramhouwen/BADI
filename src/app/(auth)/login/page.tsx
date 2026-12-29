import { Suspense } from "react";
import { Wordmark } from "@/components/ui/wordmark";
import Image from "next/image";
import { LoginForm } from "./login-form";

export const metadata = { title: "Inloggen" };

export default function LoginPage() {
  return (
    <main className="min-h-dvh">
      <section className="relative h-[52dvh] min-h-[380px] w-full overflow-hidden">
        <Image src="/photos/login-hero.jpg" alt="" fill priority sizes="100vw" className="object-cover object-[50%_30%]" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#232323]/35 via-[#232323]/20 to-[#f8f4ee]" />
        <div className="absolute inset-x-0 bottom-0 flex flex-col items-center px-6 pb-8 text-center" style={{ paddingTop: "var(--sat)" }}>
          <Wordmark size={64} light className="drop-shadow-[0_8px_24px_rgba(35,35,35,0.35)]" />
          <p className="mt-5 font-display text-[30px] italic leading-tight text-white drop-shadow-[0_2px_12px_rgba(35,35,35,0.5)]">
            Samen naar
            <br />
            de eindstreep
          </p>
          <p className="mt-3 text-[11px] font-medium uppercase tracking-[0.28em] text-white/85">TCS Amsterdam Marathon 2027</p>
        </div>
      </section>
      <section className="-mt-6 px-5 pb-10">
        <div className="mx-auto w-full max-w-sm">
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
