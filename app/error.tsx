"use client"; // Error boundaries must be Client Components
import { Button, Mark } from "@/components/ui";
import { useEffect } from "react";
import Link from "next/link";
import { CONTACT } from "./content/site";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <main data-surface="ink" className="grid min-h-svh place-items-center bg-ink px-6 text-center text-ivory">
      <div>
        <Link href="/" aria-label="THE FURN home" className="inline-block"><Mark className="mx-auto h-8 w-auto" /></Link>
        <p className="mt-16 text-xs font-semibold uppercase tracking-[0.3em] text-[var(--fg-accent)]">Something went wrong</p>
        <h1 className="mt-4 text-5xl leading-[1] font-bold tracking-tight md:text-7xl">A hinge came loose.<br /><span className="text-stone">We&apos;re on it.</span></h1>
        <p className="mx-auto mt-6 max-w-md text-ivory/75">This page didn&apos;t load properly. Try again, or reach us directly on WhatsApp.</p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Button variant="brass" onClick={() => retry()}>Try again</Button>
          <Button href={CONTACT.whatsapp} variant="outline-light">WhatsApp us</Button>
        </div>
      </div>
    </main>
  );
}
