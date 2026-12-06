"use client";
import { useRef } from "react";
import { motion, useTransform } from "motion/react";
import { Pic } from "@/components/ui/pic";
import { ease } from "./ease";
import { useSmoothScroll } from "./scroll";

// Image wipes in with a clip reveal and drifts on scroll
export function ParallaxImg({ src, alt, className = "", quality }: { src: string; alt: string; className?: string; quality?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useSmoothScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-8%", "8%"]);
  return (
    <motion.div ref={ref} className={`overflow-hidden ${className}`} initial={{ clipPath: "inset(100% 0 0 0)" }}
      whileInView={{ clipPath: "inset(0% 0 0 0)" }} viewport={{ once: true }} transition={{ duration: 1.3, ease }}>
      <motion.div style={{ y, scale: 1.18 }} className="h-full w-full will-change-transform"><Pic src={src} alt={alt} quality={quality} className="h-full w-full object-cover" /></motion.div>
    </motion.div>
  );
}

// Full-width photo band
export function WideningImage({ src, alt }: { src: string; alt: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useSmoothScroll({ target: ref, offset: ["start end", "end start"] });
  // Full width edge to edge; the photo slowly zooms out and drifts as you scroll past
  const scale = useTransform(scrollYProgress, [0, 1], [1.25, 1.05]);
  const y = useTransform(scrollYProgress, [0, 1], ["-6%", "6%"]);
  return (
    <div ref={ref} className="h-[85svh] w-full overflow-hidden">
      <motion.div style={{ scale, y }} className="h-full w-full will-change-transform"><Pic src={src} alt={alt} preload fetchPriority="high" className="h-full w-full object-cover" /></motion.div>
    </div>
  );
}

// next/image that motion can animate (scale, y, opacity)
export const MotionPic = motion.create(Pic);
