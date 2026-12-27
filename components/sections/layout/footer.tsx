"use client";
import { useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import { useMotionTemplate, useReducedMotion } from "motion/react";
import { Reveal, RollText, motion, useTransform, useSmoothScroll, ease } from "@/components/motion";
import { Pic } from "@/components/ui";
import { links, BUSINESS, CONTACT } from "@/app/content/site";
import { services } from "@/app/content/services";

const social: { n: string; href: string; icon: React.ReactNode }[] = [
  { n: "Instagram", href: CONTACT.instagram.href, icon: <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-6 w-6"><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none" /></svg> },
  { n: "Pinterest", href: CONTACT.pinterest, icon: <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6"><path d="M12 2C6.5 2 3 5.7 3 9.8c0 2.5 1.4 4.6 3.4 5.2.3.1.5 0 .6-.3l.3-1.1c.1-.3 0-.4-.2-.6-.6-.7-.9-1.6-.9-2.8 0-3.1 2.3-5.3 5.5-5.3 3 0 4.7 1.8 4.7 4.3 0 3.2-1.4 5.9-3.6 5.9-1.2 0-2-1-1.7-2.2.3-1.4 1-3 1-4 0-.9-.5-1.7-1.5-1.7-1.2 0-2.1 1.2-2.1 2.9 0 1 .4 1.8.4 1.8l-1.4 5.9c-.3 1.3 0 3.1 0 3.3 0 .1.2.2.3.1.1-.1 1.4-1.8 1.9-3.5l.7-2.7c.4.7 1.4 1.3 2.5 1.3 3.3 0 5.5-3 5.5-7C21 5 17.5 2 12 2z" /></svg> },
  { n: "LinkedIn", href: CONTACT.linkedin, icon: <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6"><path d="M4.98 3.5a2.5 2.5 0 11-.01 5 2.5 2.5 0 01.01-5zM3 9.75h4v11H3v-11zm6.5 0h3.8v1.5h.05c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.78 2.65 4.78 6.1v5.45h-4v-4.83c0-1.15-.02-2.63-1.6-2.63-1.6 0-1.85 1.25-1.85 2.55v4.91h-4v-11z" /></svg> },
  { n: "WhatsApp", href: CONTACT.whatsapp, icon: <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6"><path d="M12 3a9 9 0 00-7.8 13.5L3 21l4.6-1.2A9 9 0 1012 3zm4.4 12.3c-.2.5-1.1 1-1.6 1-.4.1-.9.1-2.9-.7-2.4-1-4-3.4-4.1-3.6-.1-.2-1-1.3-1-2.5s.6-1.8.9-2c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 1.9c.1.2.1.4 0 .5l-.4.6c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.8-1c.2-.2.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.8-.1 1.4z" /></svg> },
];

// Dark footer over one of our own kitchen photos (like a card, matching the CTA above it)
// Current year, read in the browser (pages are prerendered, so the server can't know "today")
const noSubscribe = () => () => {};
function CurrentYear() {
  return useSyncExternalStore(noSubscribe, () => String(new Date().getFullYear()), () => "");
}

export function Footer() {
  const contact: [string, string, string][] = [
    ["Phone", CONTACT.phone.label, CONTACT.phone.href],
    ["Email", CONTACT.email, `mailto:${CONTACT.email}`],
    ["Address", CONTACT.address, CONTACT.maps],
  ];
  // Arch reveal: the panel's top starts as a dome and flattens into a full-width block as it scrolls in
  const ref = useRef<HTMLElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useSmoothScroll({ target: ref, offset: ["start end", "start 25%"] });
  const side = useTransform(scrollYProgress, [0, 1], [still ? 0 : 7, 0]);
  const dome = useTransform(scrollYProgress, [0, 1], [still ? 0 : 46, 0]);
  const clipPath = useMotionTemplate`inset(0 ${side}% 0 ${side}% round ${dome}vw ${dome}vw 0 0)`;
  return (
    <footer ref={ref}>
      <motion.div style={{ clipPath }} className="relative overflow-hidden bg-ink px-5 pt-16 pb-6 text-ivory md:px-12 md:pt-20">
        <Pic src="/works/globcon/11.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-60" />
        <div aria-hidden className="absolute inset-0 bg-linear-to-b from-ink via-ink/85 to-ink/35" />
        <div className="relative">
          <div className="grid gap-12 lg:grid-cols-[1.1fr_2fr] lg:gap-14">
            <Reveal>
              <p className="max-w-md text-2xl leading-snug font-medium tracking-tight md:text-3xl lg:max-w-sm">Tailored modular furniture, designed for the way you live.</p>
              <h2 className="mt-10 text-sm font-semibold tracking-[0.25em] uppercase lg:mt-12">Follow us</h2>
              <ul className="mt-5 flex flex-wrap gap-3">
                {social.map((s) => (
                  <li key={s.n}>
                    <a href={s.href} target="_blank" rel="noreferrer" aria-label={s.n} title={s.n}
                      className="grid h-12 w-12 place-items-center rounded-2xl md:h-14 md:w-14 bg-ivory/10 backdrop-blur-md transition-all duration-500 hover:-translate-y-1 hover:bg-brass hover:text-ink">{s.icon}</a>
                  </li>
                ))}
              </ul>
            </Reveal>
            <div className="grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-[0.8fr_1.1fr_1.5fr] md:gap-10">
              <Reveal delay={0.1}>
                <nav aria-labelledby="footer-menu-heading">
                  <h2 id="footer-menu-heading" className="mb-5 text-xs font-semibold tracking-[0.2em] text-ivory/65 uppercase">Menu</h2>
                  <ul className="space-y-0.5 text-base md:text-lg">
                    {links.map(([t, h]) => <li key={t}><Link href={h} className="group inline-flex min-h-11 items-center text-ivory/85 hover:text-ivory"><RollText>{t}</RollText></Link></li>)}
                  </ul>
                </nav>
              </Reveal>
              <Reveal delay={0.2}>
                <nav aria-labelledby="footer-services-heading">
                  <h2 id="footer-services-heading" className="mb-5 text-xs font-semibold tracking-[0.2em] text-ivory/65 uppercase">Services</h2>
                  <ul className="space-y-0.5 text-base md:text-lg">
                    {services.map((s) => <li key={s.slug}><Link href={`/services/${s.slug}`} className="group inline-flex min-h-11 items-center text-ivory/85 hover:text-ivory"><RollText>{s.t}</RollText></Link></li>)}
                  </ul>
                </nav>
              </Reveal>
              <Reveal delay={0.3} className="col-span-2 md:col-span-1">
                <h2 className="mb-5 text-xs font-semibold tracking-[0.2em] text-ivory/65 uppercase">Contact</h2>
                <ul className="space-y-5">
                  {contact.map(([k, v, href]) => (
                    <li key={k}>
                      <p className="text-sm text-ivory/65">{k}</p>
                      <a href={href} target={href?.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="mt-0.5 flex min-h-11 items-center text-base leading-snug wrap-break-word text-ivory/90 hover:text-ivory md:text-lg">{v}</a>
                    </li>
                  ))}
                </ul>
              </Reveal>
            </div>
          </div>

          <div className="mt-16 flex flex-col gap-2 border-t sm:flex-row sm:flex-wrap sm:justify-between sm:gap-4 md:mt-20 border-ivory/15 pt-6 text-sm text-ivory/70">
            <span>© <CurrentYear />{` ${BUSINESS.legalName}. All rights reserved.`}</span>
            <span>Tailored modular furniture · Surat, India · <Link href="/privacy" className="underline-offset-4 hover:text-ivory hover:underline">Privacy</Link></span>
          </div>
          {/* Giant wordmark: letters rise one after another when the bottom of the page comes into view */}
          {/* The row is what's observed: the letters start clipped below it, so they can't trigger themselves */}
          <motion.p aria-hidden initial="hidden" whileInView="show" viewport={{ once: true, margin: "0px 0px -5% 0px" }}
            className="mt-8 flex justify-center overflow-hidden text-center text-[17vw] leading-[0.82] font-bold tracking-[-0.05em] whitespace-nowrap select-none">
            {"THE FURN".split("").map((l, i) => (
              <motion.span key={i} variants={{ hidden: { y: "105%" }, show: { y: 0, transition: { duration: 1.1, ease, delay: i * 0.05 } } }}
                className="inline-block bg-linear-to-b from-ivory via-ivory/70 to-transparent bg-clip-text text-transparent">{l === " " ? "\u00a0" : l}</motion.span>
            ))}
          </motion.p>
        </div>
      </motion.div>
    </footer>
  );
}
