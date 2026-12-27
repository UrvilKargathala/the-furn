"use client";
import { useEffect } from "react";
import Lenis from "lenis";
import { motion, useScroll, useTransform, useSpring } from "motion/react";

// Back/forward should keep the old scroll position; every other page change starts at the top
let backForward = false;
if (typeof window !== "undefined") window.addEventListener("popstate", () => { backForward = true; });

// The page the visitor arrived on. On a slow phone they may already be scrolling before this code runs,
// so arriving never moves them. A refresh is not an arrival: it still aims for the top.
let arrivedOn = typeof window === "undefined" ? null : location.pathname;
function isArrival() {
  const arrival = arrivedOn === location.pathname;
  arrivedOn = null;
  const [entry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  return arrival && entry?.type !== "reload";
}

let activeLenis: Lenis | null = null;
let scrollLockCount = 0;

// Pause/resume Lenis smooth scroll while a modal overlay is open (reference-counted for nested overlays)
export function lockSmoothScroll() {
  scrollLockCount += 1;
  if (scrollLockCount === 1) activeLenis?.stop();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    scrollLockCount = Math.max(0, scrollLockCount - 1);
    if (scrollLockCount === 0) activeLenis?.start();
  };
}

// Programmatically scroll to a vertical document offset, coordinating with Lenis when active
// and respecting prefers-reduced-motion with instant scrolling.
export function scrollToY(top: number) {
  if (typeof window === "undefined") return;
  const target = Math.max(0, Math.round(top));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (activeLenis) {
    activeLenis.scrollTo(target, {
      immediate: reducedMotion,
      duration: reducedMotion ? 0 : 0.35,
      force: true,
    });
    return;
  }
  window.scrollTo({ top: target, behavior: reducedMotion ? "instant" : "smooth" });
}

export function SmoothScroll() {
  useEffect(() => {
    const arrival = isArrival();
    if (!backForward && !location.hash) { if (!arrival) window.scrollTo(0, 0); }
    // Pages with a slug arrive hidden behind their loading state, so the browser can look for the #section
    // before it is visible and give up. Finish the jump, unless the visitor has already scrolled.
    else if (!backForward && window.scrollY === 0) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    backForward = false;
    // Respect "reduce motion": keep the browser's native scrolling
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({
      lerp: 0.075,           // lower = longer, softer glide after each wheel step
      wheelMultiplier: 0.9,  // slightly calmer mouse wheel
      touchMultiplier: 1.4,  // trackpads and touch keep their natural speed
      smoothWheel: true,
      anchors: true,         // in-page links (#contact etc.) glide instead of jumping
    });
    activeLenis = lenis;
    if (scrollLockCount > 0) lenis.stop();
    let id = requestAnimationFrame(function raf(t) {
      lenis.raf(t);
      id = requestAnimationFrame(raf);
    });
    return () => {
      cancelAnimationFrame(id);
      if (activeLenis === lenis) activeLenis = null;
      lenis.destroy();
    };
  }, []);
  return null;
}

// Scroll progress for scroll-linked animation (parallax, sticky sections), lightly damped
// so movement glides with the page instead of stepping with each wheel tick.
export function useSmoothScroll(options: Parameters<typeof useScroll>[0]) {
  const { scrollYProgress, ...rest } = useScroll(options);
  const spring = useSpring(scrollYProgress, { stiffness: 180, damping: 32, mass: 0.35, restDelta: 0.0005 });
  // Always a real number between 0 and 1: sections that turn progress into a list index
  // (Studio "In numbers", Our Story chapters) must never see -0.001, 1.002 or NaN
  const smooth = useTransform(spring, (v) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0));
  return { ...rest, scrollYProgress: smooth };
}

export { motion, useScroll, useTransform };
