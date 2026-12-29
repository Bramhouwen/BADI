import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[70dvh] w-full max-w-sm flex-col items-center justify-center px-6 text-center">
      <h1 className="text-balance font-display text-[34px] leading-[1.05] text-ink">Deze pagina is er niet</h1>
      <p className="mt-2 text-[14px] leading-snug text-muted">Misschien is hij verwijderd, of klopt de link niet meer.</p>
      <Link href="/" className="espresso mt-6 flex h-12 items-center rounded-full px-6 text-[14px] font-medium">
        Naar Home
      </Link>
    </div>
  );
}
