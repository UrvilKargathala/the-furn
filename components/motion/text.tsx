"use client";
import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform, useInView, useReducedMotion, animate } from "motion/react";
import { ease } from "./ease";
import { useSmoothScroll } from "./scroll";

// Words slide up from a mask, staggered. Hidden at 160% so no letter tops peek through the mask's bottom padding. The outer span is what gets observed:
// the inner words start clipped (invisible), so they can't trigger whileInView themselves.
export function SplitText({ text, className = "", delay = 0, play }: { text: string; className?: string; delay?: number; play?: boolean }) {
  const reduced = useReducedMotion();
  const word = { hidden: { y: "160%" }, show: (i: number) => ({ y: 0, transition: reduced ? { duration: 0 } : { duration: 1, ease, delay: delay + i * 0.06 } }) };
  const trigger = play === undefined
    ? { whileInView: "show", viewport: { once: true } }
    : { animate: play ? "show" : "hidden" };
  return (
    <motion.span className={className} initial={reduced ? false : "hidden"} {...trigger}>
      <span className="sr-only">{text}</span>
      {text.split(" ").map((w, i) => (
        <span key={i} aria-hidden className="-mb-[0.18em] inline-block max-w-full overflow-hidden pb-[0.3em] align-bottom [overflow-wrap:anywhere]">
          <motion.span className="inline-block max-w-full [overflow-wrap:anywhere]" variants={word} custom={i}>{w}&nbsp;</motion.span>
        </span>
      ))}
    </motion.span>
  );
}

// Paragraph whose words light up as you scroll through it; `blur` also brings each word into focus.
// Words start at half strength (not fainter) so the text still passes contrast checks (3:1 for large text)
// before the visitor has scrolled to it.
const FAINT = 0.5;
export function ScrollWords({ text, className = "", blur = false }: { text: string; className?: string; blur?: boolean }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useSmoothScroll({ target: ref, offset: ["start 85%", "end 45%"] });
  const words = text.split(" ");
  return (
    <p ref={ref} className={className}>
      {words.map((w, i) => blur
        ? <BlurWord key={i} p={scrollYProgress} range={[i / words.length, Math.min(1, (i + 2.5) / words.length)]}>{w}</BlurWord>
        : <Word key={i} p={scrollYProgress} range={[i / words.length, (i + 1) / words.length]}>{w}</Word>)}
    </p>
  );
}
function Word({ children, p, range }: { children: string; p: ReturnType<typeof useScroll>["scrollYProgress"]; range: [number, number] }) {
  const opacity = useTransform(p, range, [FAINT, 1]);
  return <motion.span style={{ opacity }}>{children} </motion.span>;
}
// Each word starts soft and faint, then sharpens and rises a touch; neighbours overlap so it reads as a wave
function BlurWord({ children, p, range }: { children: string; p: ReturnType<typeof useScroll>["scrollYProgress"]; range: [number, number] }) {
  const opacity = useTransform(p, range, [FAINT, 1]);
  const filter = useTransform(p, range, ["blur(10px)", "blur(0px)"]);
  const y = useTransform(p, range, [10, 0]);
  return <><motion.span className="inline-block will-change-[filter,opacity]" style={{ opacity, filter, y }}>{children}</motion.span>{" "}</>;
}

// Number counts up once visible
export function Counter({ to, suffix = "" }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  // The server HTML carries the final number (for search engines, AI and slow phones); only the visible digits count up
  const [n, setN] = useState(to);
  useEffect(() => {
    if (!inView) return;
    const c = animate(0, to, { duration: 2, ease, onUpdate: (v) => setN(Math.round(v)) });
    return () => c.stop();
  }, [inView, to]);
  return <span ref={ref}><span className="sr-only">{to}{suffix}</span><span aria-hidden>{n}{suffix}</span></span>;
}

// Hover: label rolls up and a copy rolls in from below (needs a `group` parent)
export function RollText({ children }: { children: string }) {
  return (
    <span className="relative inline-block overflow-hidden align-bottom">
      <span className="block transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-hover:-translate-y-full">{children}</span>
      <span aria-hidden className="absolute inset-0 block translate-y-full transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-hover:translate-y-0">{children}</span>
    </span>
  );
}
