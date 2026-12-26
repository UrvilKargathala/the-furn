"use client";
import { motion, useReducedMotion } from "motion/react";
import { ease } from "./ease";
import { phoneSkip } from "./phone";

// Fade + rise when scrolled into view
export function Reveal({ children, delay = 0, className = "", "data-surface": surface }: { children: React.ReactNode; delay?: number; className?: string; "data-surface"?: "ivory" | "sand" | "ink" | "brass" }) {
  const reduced = useReducedMotion();
  return (
    <motion.div data-surface={surface} className={className} initial={reduced ? false : { opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10% 0px" }} transition={reduced ? { duration: 0 } : { duration: 1, ease, delay }}>
      {children}
    </motion.div>
  );
}

// Hero copy and buttons: rise out of a soft blur, one after another via `delay`
export function BlurIn({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.div className={className} initial={reduced ? false : { opacity: 0, y: 24, filter: "blur(10px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={reduced ? { duration: 0 } : { duration: 1, ease, delay, ...phoneSkip }}>
      {children}
    </motion.div>
  );
}

// Mount animation usable from server components (props must be plain data)
export function Appear({ children, className, initial, animate, transition }: {
  children?: React.ReactNode; className?: string;
  initial: Record<string, number | string>; animate: Record<string, number | string>; transition?: Record<string, unknown>;
}) {
  return <motion.div className={className} initial={initial} animate={animate} transition={transition}>{children}</motion.div>;
}

// Hero media intro: starts as a small rounded frame in the centre and opens out to fill the hero,
// while the photo or film inside settles from a slight zoom. Usable from server components.
export function HeroGrow({ children, className = "" }: { children?: React.ReactNode; className?: string }) {
  return (
    <motion.div className={`absolute inset-0 ${className}`}
      initial={{ clipPath: "inset(34% 30% 34% 30% round 20px)" }} animate={{ clipPath: "inset(0% 0% 0% 0% round 0px)" }}
      transition={{ duration: 1.5, ease: [0.76, 0, 0.24, 1], delay: 0.2, ...phoneSkip }}>
      <motion.div className="h-full w-full" initial={{ scale: 1.35 }} animate={{ scale: 1 }} transition={{ duration: 2.2, ease, delay: 0.2 }}>
        {children}
      </motion.div>
    </motion.div>
  );
}
