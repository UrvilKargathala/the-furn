import { Button, Mark, Pic } from "@/components/ui";
import Link from "next/link";

export const metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <main data-surface="ink" className="relative grid min-h-svh place-items-center overflow-hidden bg-ink px-6 text-center text-ivory">
      <Pic src="/works/globcon/11.jpg" alt="" preload className="absolute inset-0 h-full w-full object-cover opacity-25" />
      <div className="relative">
        <Link href="/" aria-label="THE FURN home" className="inline-block"><Mark className="mx-auto h-8 w-auto" /></Link>
        <p className="mt-16 text-xs font-semibold uppercase tracking-[0.3em] text-[var(--fg-accent)]">Error 404</p>
        <h1 className="mt-4 text-5xl leading-[1] font-bold tracking-tight md:text-8xl">This page<br /><span className="text-stone">has moved.</span></h1>
        <p className="mx-auto mt-6 max-w-md text-ivory/75">The page you are looking for has moved or no longer exists. Visit our work, or come and see us at the studio.</p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Button href="/works" variant="brass">See our work</Button>
          <Button href="/studio" variant="outline-light">Visit the studio</Button>
        </div>
      </div>
    </main>
  );
}
