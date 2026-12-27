"use client";
import Link from "next/link";
import { useState } from "react";
import { Reveal } from "@/components/motion";
import { Label, Heading } from "@/components/ui";

// FAQ list used on Home, Services, Studio and Blog pages.
// Native <details> so every answer is in the page HTML for search engines and
// AI assistants, while visitors open one at a time. The first is open so the format is obvious.
export function Faqs({ name, faqs, links = [], accent }: { name: string; faqs: { q: string; a: string }[]; links?: { t: string; href: string }[]; accent?: string }) {
  // One answer open at a time: hovering (or clicking) a question opens it and closes the one before
  const [open, setOpen] = useState(0);
  return (
    <section id="faq" className="@container pb-24 md:pb-32">
      <div className="grid gap-12 px-5 md:px-[min(3rem,4vw)] @[48rem]:grid-cols-[1fr_1.6fr] @[48rem]:gap-x-[min(5rem,6vw)] @[48rem]:gap-y-20">
        <div className="min-w-0 @[48rem]:sticky @[48rem]:top-32 @[48rem]:self-start">
          <Label>FAQ</Label>
          <Heading text="Questions about" accent={accent ?? name.toLowerCase()} />
          <Reveal><p className="mt-6 max-w-sm text-lg text-ink/70">Still unsure? Message us on WhatsApp, or visit our studio to see more. Walk-ins are welcome.</p></Reveal>
          {links.length > 0 && (
            <Reveal delay={0.1}>
              <p className="mt-10 text-xs font-semibold tracking-[0.2em] text-ink/65 uppercase">Further reading</p>
              <ul className="mt-3 space-y-1">
                {links.map((l) => <li key={l.href}><Link href={l.href} className="group inline-flex min-h-11 items-center gap-2 text-lg font-semibold underline-offset-4 hover:underline"><span>{l.t}</span><span aria-hidden className="text-brass">↗</span></Link></li>)}
              </ul>
            </Reveal>
          )}
        </div>
        <div className="min-w-0 border-t border-ink/15">
          {faqs.map((f, i) => (
            <Reveal key={f.q} delay={Math.min(i, 4) * 0.05}>
              <details open={open === i} onMouseEnter={() => setOpen(i)} className="group border-b border-ink/15">
                <summary onClick={(e) => { e.preventDefault(); setOpen(open === i ? -1 : i); }} className="flex cursor-pointer list-none items-start justify-between gap-6 py-6 text-xl font-semibold tracking-tight md:text-2xl [&::-webkit-details-marker]:hidden">
                  <h3>{f.q}</h3>
                  <span aria-hidden className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full border border-border-control text-lg transition-transform duration-500 group-open:rotate-45 group-open:border-brass group-open:bg-brass group-open:text-ink">+</span>
                </summary>
                <p className="max-w-[62ch] pb-7 text-lg leading-relaxed text-ink/75">{f.a}</p>
              </details>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
