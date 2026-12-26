"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMotionValueEvent } from "motion/react";
import { RollText, motion, useScroll, ease } from "@/components/motion";
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger, Mark, phoneIcon } from "@/components/ui";
import { links, CONTACT } from "@/app/content/site";

function Logo({ compact = false, onClick }: { compact?: boolean; onClick?: () => void }) {
  return (
    <Link href="/" onClick={onClick} className="focus-ring flex min-h-11 items-center rounded-lg text-ivory">
      <Mark className={`w-auto transition-all duration-500 ${compact ? "h-6" : "h-7 md:h-9"}`} />
      <span className="sr-only">THE FURN</span>
    </Link>
  );
}

// The nav slides in on the first page of a visit only; after that it stays anchored through page changes
let navIntroPlayed = false;

// `light` = page starts on a light background, so the bar needs its dark fill even at the top
// Pages shown in a dropdown under a main menu item
const subLinks: Record<string, [string, string][]> = {
};

export function Nav({ show = true, light = false }: { show?: boolean; light?: boolean }) {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [atTop, setAtTop] = useState(true);
  const anchor = useRef(0);
  const headerBarRef = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll();
  // Direction is measured from where it last changed, so slow trackpad scrolls still count
  useMotionValueEvent(scrollY, "change", (y) => {
    if (open) return;
    setAtTop(y <= 120);
    if (y <= 120) { setHidden(false); anchor.current = y; return; }
    if (headerBarRef.current?.matches(":has(:focus-visible)")) { setHidden(false); anchor.current = y; return; }
    // Hide while scrolling down, bring it back as soon as the user scrolls up
    if (y - anchor.current > 12) { setHidden(true); anchor.current = y; }
    else if (anchor.current - y > 12) { setHidden(false); anchor.current = y; }
    else if ((hidden && y > anchor.current) || (!hidden && y < anchor.current)) anchor.current = y;
  });
  const clear = atTop && !light;
  const path = usePathname();
  const current = links.map(([, h]) => h).find((h) => h !== "/contact" && (h === "/" ? path === "/" : path.startsWith(h)));
  const [hover, setHover] = useState<string | null>(null);
  const pill = hover ?? current;
  const [intro] = useState(() => !navIntroPlayed);
  useEffect(() => { if (show) navIntroPlayed = true; }, [show]);
  useEffect(() => {
    if (!open) return;
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = (e: MediaQueryListEvent) => { if (e.matches) setOpen(false); };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [open]);
  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <motion.header initial={intro ? { y: -100, opacity: 0 } : false} animate={show ? { y: 0, opacity: 1 } : {}} transition={{ duration: 1, ease, delay: 0.2 }}
        style={{ viewTransitionName: "site-header" }} className="pointer-events-none fixed inset-x-0 top-0 z-50">
        {/* Keyboard focus brings the hidden header back; a tap or click must not, or it would stop hiding on scroll */}
        <div ref={headerBarRef} onFocus={(e) => { if (e.target.matches(":focus-visible")) { setHidden(false); anchor.current = scrollY.get(); } }}
          className={`transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] has-[:focus-visible]:translate-y-0 ${hidden ? "-translate-y-[150%]" : "translate-y-0"}`}>
        <nav data-surface="ink" className={`pointer-events-auto flex w-full items-center justify-between gap-10 border-b px-5 text-ivory transition-all duration-700 ease-[cubic-bezier(.22,1,.36,1)] md:px-12 ${clear ? "border-transparent bg-transparent py-4" : "border-ivory/10 bg-ink/80 py-3 backdrop-blur-xl"}`}>
          <Logo />
          {/* One pill glides behind whichever link is hovered, and rests on the current page otherwise */}
          <ul onMouseLeave={() => setHover(null)}
            onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHover(null); }}
            className={`hidden items-center gap-1 transition-all duration-500 lg:flex text-[17px]`}>
            {links.map(([t, h]) => (
              <li key={t} className="group/sub relative">
                {h === "/contact"
                  ? <Link href={h} onFocus={() => setHover(null)} className="focus-ring btn-fill btn-fill-ivory group ml-2 block rounded-full bg-brass px-5 py-2 font-semibold text-ink"><RollText>{t}</RollText></Link>
                  : <Link href={h} onMouseEnter={() => setHover(h)} onFocus={() => setHover(h)} aria-current={current === h ? "page" : undefined}
                      className="focus-ring group relative isolate block rounded-full px-4 py-2">
                      {pill === h && (
                        <motion.span layoutId="nav-pill" aria-hidden className={`absolute inset-0 -z-10 rounded-full ${hover ? "bg-ivory/20" : "bg-ivory/12"}`}
                          transition={{ type: "spring", stiffness: 380, damping: 34, mass: 0.8 }} />
                      )}
                      <RollText>{t}</RollText>
                    </Link>}
                {subLinks[h] && (
                  // Dropdown on hover or keyboard focus
                  <div className="invisible absolute top-full left-0 pt-3 opacity-0 transition-all duration-300 group-hover/sub:visible group-hover/sub:opacity-100 group-focus-within/sub:visible group-focus-within/sub:opacity-100">
                    <ul className="min-w-60 rounded-2xl border border-ivory/10 bg-ink/95 p-2 text-base shadow-xl backdrop-blur-xl">
                      {subLinks[h].map(([st, sh]) => (
                        <li key={sh}><Link href={sh} className="focus-ring block rounded-xl px-4 py-2.5 whitespace-nowrap hover:bg-ivory/10">{st}</Link></li>
                      ))}
                    </ul>
                  </div>
                )}
              </li>
            ))}
          </ul>
          <a href={CONTACT.phone.href} aria-label={`Call us on ${CONTACT.phone.label}`} className="focus-ring ml-auto hidden h-11 w-11 place-items-center rounded-full border border-[var(--border-control)] md:grid lg:hidden">{phoneIcon}</a>
          <DrawerTrigger asChild>
            <button type="button" aria-label="Menu" className="focus-ring ml-auto grid h-11 w-11 place-items-center rounded-full md:ml-0 lg:hidden">
              <span className="relative block h-3 w-6" aria-hidden="true">
                <span className={`absolute left-0 h-0.5 w-6 bg-current transition-all duration-300 ${open ? "top-1.5 rotate-45" : "top-0"}`} />
                <span className={`absolute left-0 h-0.5 bg-current transition-all duration-300 ${open ? "top-1.5 w-6 -rotate-45" : "top-3 w-4"}`} />
              </span>
            </button>
          </DrawerTrigger>
        </nav>
        </div>
      </motion.header>
      <DrawerContent title="Navigation menu" overlayClassName="lg:hidden" className="border-b border-ivory/10 bg-ink text-ivory lg:hidden">
        <div className="flex items-center justify-between border-b border-ivory/10 px-5 py-3 md:px-12">
          <Logo onClick={() => setOpen(false)} />
          <DrawerClose asChild>
            <button type="button" aria-label="Close menu" className="focus-ring grid h-11 w-11 place-items-center rounded-full text-ivory">
              <span className="relative block h-3 w-6" aria-hidden="true">
                <span className="absolute top-1.5 left-0 h-0.5 w-6 rotate-45 bg-current" />
                <span className="absolute top-1.5 left-0 h-0.5 w-6 -rotate-45 bg-current" />
              </span>
            </button>
          </DrawerClose>
        </div>
        <nav aria-label="Mobile navigation" className="p-3">
          {links.map(([t, h]) => (
            <div key={t}>
              <Link href={h} onClick={() => setOpen(false)} aria-current={current === h ? "page" : undefined} className="focus-ring block rounded-2xl px-4 py-3 text-lg font-medium hover:bg-ivory/10">{t}</Link>
              {subLinks[h]?.filter(([, sh]) => sh !== h).map(([st, sh]) => (
                <Link key={sh} href={sh} onClick={() => setOpen(false)} className="focus-ring block rounded-2xl py-2.5 pr-4 pl-8 text-base text-ivory/80 hover:bg-ivory/10">{st}</Link>
              ))}
            </div>
          ))}
        </nav>
      </DrawerContent>
    </Drawer>
  );
}
