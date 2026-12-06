"use client";
import { Reveal, motion, ease } from "@/components/motion";
import { Mark } from "./mark";

// Section tag: a tiny brass bench mark (from the logo), the label in spaced small caps,
// and a hairline that draws itself out when the section scrolls into view
export function Label({ children, dark = false }: { children: string; dark?: boolean }) {
  return (
    <Reveal>
      <span className={`inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.3em] ${dark ? "text-ivory/75" : "text-ink/65"}`}>
        <Mark className="h-3 w-auto shrink-0 text-brass" />
        <span>{children}</span>
        <motion.span aria-hidden className="h-px w-14 origin-left bg-brass/70"
          initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 1.1, ease, delay: 0.25 }} />
      </span>
    </Reveal>
  );
}
