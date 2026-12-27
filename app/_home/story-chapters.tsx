"use client";
import { motion, useTransform, MotionPic, useSmoothScroll } from "@/components/motion";
import { useRef } from "react";
import type { MotionValue } from "motion/react";

// Story chapters: photos swap and copy changes as the section scrolls (pinned, like prismae / pietra)
export const chapters = [
  { n: "01", t: "We start in the studio", d: "Walk-ins are welcome. Before we draw anything, we understand your requirements, your lifestyle and your preferences. Every module begins with you, not a catalogue. Lighting and Vastu are studied when we visit the site, after the quote and advance.", img: "/works/serene-art/cover.webp", alt: "L-shaped modular kitchen in matte sage and oak by THE FURN, Surat" },
  { n: "02", t: "We design around you", d: "Layouts, finishes and hardware are chosen with you, then shown in 3D so you can walk through the plan before anything is cut.", img: "/works/casa-rivera/01.jpg", alt: "Dark modular kitchen with a timber breakfast counter and glass display units by THE FURN" },
  { n: "03", t: "One team, design and execution", d: "Every shutter is cut, edge-banded and assembled in our contracted factories in Pune and Mumbai, on German machinery, then installed by our own team.", img: "/works/island-axis/cover.webp", alt: "Island modular kitchen with marble tops by THE FURN" },
];

export function ChapterImg({ src, alt, i, n, p }: { src: string; alt: string; i: number; n: number; p: MotionValue<number> }) {
  const clip = useTransform(p, i === 0 ? [0, 1] : [Math.max(0, i / n - 0.1), i / n + 0.04],
    i === 0 ? ["inset(0% 0 0 0)", "inset(0% 0 0 0)"] : ["inset(100% 0 0 0)", "inset(0% 0 0 0)"]);
  const scale = useTransform(p, [i / n - 0.1, (i + 1) / n], [1.3, 1.05]);
  return (
    <motion.div style={{ clipPath: clip }} className="absolute inset-0">
      <MotionPic src={src} alt={alt} sizes="(min-width: 768px) 50vw, 100vw" style={{ scale }} className="h-full w-full object-cover" />
    </motion.div>
  );
}

export function ChapterText({ c, i, n, p }: { c: (typeof chapters)[number]; i: number; n: number; p: MotionValue<number> }) {
  const a = i / n, b = (i + 1) / n, first = i === 0, last = i === n - 1;
  // Fade in just after the chapter starts and out just before it ends, so two chapters never show at once
  const range = [first ? 0 : a + 0.01, first ? 0.001 : a + 0.07, b - 0.09, b - 0.03];
  const opacity = useTransform(p, range, [first ? 1 : 0, 1, 1, last ? 1 : 0]);
  const y = useTransform(p, range, [first ? 0 : 40, 0, 0, last ? 0 : -40]);
  return (
    <motion.div style={{ opacity, y }} className="absolute inset-0 flex flex-col justify-center">
      <span className="font-mono text-sm tracking-[0.2em] text-brass-deep">{c.n} / 0{n}</span>
      <h3 className="mt-3 text-3xl leading-[1.05] font-bold tracking-[-0.03em] md:mt-4 md:text-7xl short:mt-2 short:text-2xl md:short:text-3xl">{c.t}</h3>
      <p className="mt-4 max-w-md text-base leading-relaxed text-ink/70 md:mt-6 md:text-xl short:mt-3 short:text-sm short:leading-normal">{c.d}</p>
    </motion.div>
  );
}

export function Chapters() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress: p } = useSmoothScroll({ target: ref, offset: ["start start", "end end"] });
  const n = chapters.length;
  return (
    <div ref={ref} className="relative h-[240svh] md:h-[240vh]">
      <div className="sticky top-0 flex h-svh flex-col justify-center gap-5 px-5 pt-16 md:grid md:grid-cols-[1.1fr_1fr] md:items-center md:gap-16 md:px-12 md:pt-0 short:grid short:grid-cols-2 short:items-center short:gap-8 short:pt-0">
        <div className="relative h-[34svh] shrink-0 overflow-hidden bg-ink md:h-[78svh] short:h-[78svh]">
          {chapters.map((c, i) => <ChapterImg key={c.n} src={c.img} alt={c.alt} i={i} n={n} p={p} />)}
        </div>
        <div className="flex flex-col gap-6 md:gap-10 short:gap-3">
          <div className="relative h-[42svh] md:h-[52svh] short:h-[80svh]">
            {chapters.map((c, i) => <ChapterText key={c.n} c={c} i={i} n={n} p={p} />)}
          </div>
          <div className="h-px w-full bg-ink/15"><motion.div style={{ scaleX: p }} className="h-full origin-left bg-ink" /></div>
        </div>
      </div>
    </div>
  );
}
