"use client";
import { motion, ease, Reveal } from "@/components/motion";
import { Label, Heading, Pic } from "@/components/ui";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, useInView } from "motion/react";
import { img, STATS } from "../content/site";
import type { Service } from "../content/types";

export const reasons = [
  { t: "Made to measure", d: "Every module is sized to your wall, your ceiling and your appliances, never a catalogue size.", c: "bg-ink text-[var(--fg-primary)]", surface: "ink" as const, muted: "text-[var(--fg-muted)]", r: -5 },
  { t: "German machinery", d: "Cut, edge-banded and assembled in our contracted factories in Pune and Mumbai, on German machinery, for precision you can see in every joint.", c: "bg-brass text-[var(--fg-primary)]", surface: "brass" as const, muted: "text-[var(--fg-muted)]", r: 4 },
  { t: "45-day delivery", d: "A fixed timeline from design sign-off to handover, with weekly site updates.", c: "bg-sand text-[var(--fg-primary)]", surface: "sand" as const, muted: "text-[var(--fg-muted)]", r: -3 },
  { t: `${STATS.warrantyYears}-year hardware warranty`, d: `Our branded hardware carries a ${STATS.warrantyYears}-year warranty. Carcasses are made in BWP plywood.`, c: "bg-walnut text-ivory", surface: undefined, muted: "opacity-90", r: 2 },
];

// Four reasons, side by side, each fully readable (no pinned scrolling)
export function WhyUs() {
  return (
    <section className="px-5 py-24 md:px-12 md:py-32">
      <Label>Why THE FURN</Label>
      <Heading text="Designed around" accent="how you live" />
      <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {reasons.map((r, i) => (
          <Reveal key={r.t} delay={i * 0.1} data-surface={r.surface} className={`flex min-h-72 flex-col justify-between p-8 transition-transform duration-500 hover:-translate-y-1 ${r.c}`}>
            <span className={`text-sm font-semibold ${r.muted}`}>0{i + 1} / 0{reasons.length}</span>
            <div>
              <h3 className="text-3xl font-semibold tracking-tight">{r.t}</h3>
              <p className={`mt-4 text-lg ${r.muted}`}>{r.d}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

// Option list scrolls on the right; the pinned photo on the left follows the active option (linoxa)
export function Options({ s }: { s: Service }) {
  const [active, setActive] = useState(0);
  // Options with our own photo show it; the rest keep the service photo
  const own = s.options[active].i.startsWith("/");
  return (
    <div className="mt-16 grid gap-10 md:grid-cols-2 md:gap-16">
      <div className="hidden md:block">
        <div className="sticky top-28 h-[70vh] overflow-hidden bg-ink">
          <Pic src={img(own ? s.options[active].i : s.i, 1600)} alt={own ? `${s.options[active].t}, ${s.t.toLowerCase()}` : s.t} sizes="(min-width: 768px) 50vw, 100vw" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-linear-to-t from-ink/60 via-transparent to-transparent" />
          <AnimatePresence mode="wait">
            <motion.span key={active} initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -30, opacity: 0 }} transition={{ duration: 0.4, ease }}
              className="absolute right-6 bottom-4 text-8xl leading-none font-bold tracking-tighter text-ivory">0{active + 1}</motion.span>
          </AnimatePresence>
          <div className="absolute bottom-6 left-6 rounded-full bg-ivory/90 px-5 py-2 text-sm font-semibold backdrop-blur">{s.options[active].t}</div>
        </div>
      </div>
      <div className="space-y-4">
        {s.options.map((o, i) => <OptionCard key={o.t} o={o} i={i} active={active === i} onActive={setActive} />)}
      </div>
    </div>
  );
}

export function OptionCard({ o, i, active, onActive }: { o: Service["options"][number]; i: number; active: boolean; onActive: (i: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-45% 0px -45% 0px" });
  useEffect(() => { if (inView) onActive(i); }, [inView, onActive, i]);
  return (
    <div ref={ref} data-surface={active ? "ivory" : undefined} className={`p-8 transition-all duration-500 md:flex md:min-h-[42vh] md:flex-col md:justify-center md:p-10 ${active ? "bg-ivory shadow-xl" : ""}`}>
      <span className="text-sm font-semibold text-[var(--fg-accent)]">0{i + 1}</span>
      <h3 className={`mt-3 text-3xl font-semibold tracking-tight transition-colors duration-500 md:text-5xl ${active ? "text-[var(--fg-primary)]" : "md:text-[var(--fg-muted)]"}`}>{o.t}</h3>
      <p className={`mt-4 max-w-md text-lg transition-colors duration-500 ${active ? "text-ink/75" : "text-[var(--fg-muted)]"}`}>{o.d}</p>
    </div>
  );
}
