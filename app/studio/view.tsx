import { Faqs, Nav, Footer } from "@/components/sections";
import { SmoothScroll, Reveal, SplitText, ScrollWords, RollText, HeroGrow, BlurIn } from "@/components/motion";
import { Button, Label, Heading, Pic } from "@/components/ui";
import Link from "next/link";
import { StudioVisit } from "./visit";
import { studioFaqs } from "../content/facts";
import { BUSINESS, img, MEDIA, STATS } from "../content/site";
import { HomesStat, CraftStats, CitiesMap, Journey, FinalCta } from "./parts";
import { StudioTestimonials } from "./testimonials";

const principles = [
  { t: "Made to measure", d: "No catalogue sizes. Every module is drawn for your wall, your ceiling and your appliances." },
  { t: "Honest pricing", d: "An itemised quote you sign off before production, with no surprise add-ons at handover." },
  { t: "Made in our contracted factories", d: "Every module is cut, edge-banded and assembled in our contracted factories in Pune and Mumbai, on German machinery, for a precise, lasting finish." },
  { t: "Here after handover", d: `A ${STATS.warrantyYears}-year hardware warranty and a team that picks up the phone when you call.` },
];

const brands = [
  { n: "Blum", f: "blum" },
  { n: "Kesseböhmer", f: "kessebohmer" },
  { n: "Hettich", f: "hettich" },
  { n: "Häfele", f: "hafele" },
  { n: "Grass", f: "grass" },
  { n: "Higold", f: "higold" },
  { n: "Fenix", f: "fenix" },
  { n: "Rehau", f: "rehau" },
];

export function StudioView() {
  return (
    <main>
      <SmoothScroll />
      <Nav />

      {/* Full-screen hero: a film of our own studio behind the same heading and copy */}
      <section className="relative h-svh overflow-hidden bg-ink text-ivory">
        <HeroGrow>
          <video src={`${MEDIA}/hero/studio.mp4`} poster="/works/studio-furn/cover.webp" autoPlay muted loop playsInline preload="auto"
            className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-linear-to-t from-ink/90 via-ink/25 to-ink/40" />
        </HeroGrow>
        <div className="relative z-10 flex h-full flex-col justify-end px-5 pb-12 md:px-12 md:pb-16">
          
          <BlurIn delay={0.9}><Label dark>Modular furniture studio</Label></BlurIn>
          <h1 className="mt-6 text-[12vw] leading-[0.92] font-bold tracking-[-0.04em] md:text-[6.5vw]">
            <span className="block"><SplitText text="Our studio" delay={1} /></span>
            <span className="block text-stone"><SplitText text="in Pal Gam, Surat" delay={1.2} /></span>
          </h1>
          <div className="mt-8 flex flex-wrap items-end justify-between gap-6">
            <BlurIn delay={1.45}>
              <p className="max-w-2xl text-base text-ivory/80 md:text-lg">{`${BUSINESS.name} is a modular furniture provider in Pal Gam, Surat. We design modular kitchens, wardrobes and furniture for the whole home, and manage execution from design to handover. Modules are made in our contracted factories in Pune and Mumbai, on German machinery, and installed by our own team. Experience since ${BUSINESS.experienceSince}. ${BUSINESS.legalName} established ${BUSINESS.founded}.`}</p>
            </BlurIn>
            <BlurIn delay={1.6}>
              <Button href="/works" variant="ivory" arrow>View our work</Button>
            </BlurIn>
          </div>
        </div>
      </section>

      {/* Who we are (primedecor) */}
      <section className="px-5 py-24 md:px-12 md:py-36">
        <div className="grid gap-10 md:grid-cols-[1fr_2.4fr]">
          <div className="space-y-6 text-sm">
            
            <Label>Who we are</Label>
            <Reveal><p className="text-ink/65">Based in</p><p className="font-semibold">Surat, India</p></Reveal>
            <Reveal delay={0.1}><p className="text-ink/65">Experience since</p><p className="font-semibold">{`${BUSINESS.experienceSince} · ${BUSINESS.legalName} established ${BUSINESS.founded}`}</p></Reveal>
          </div>
          <div>
            <ScrollWords className="text-3xl leading-tight font-semibold tracking-tight md:text-5xl"
              text={`We believe a home should be felt, not just seen. With over ${STATS.years} years of experience, we've helped families create kitchens they love cooking in, wardrobes that hold everything, and rooms that balance beauty with real life. Every module is drawn for your walls, your ceiling and your routine.`} />
            <Reveal><Link href="/works" className="group mt-8 inline-flex min-h-11 items-center gap-2 font-semibold"><RollText>See all projects</RollText><span className="transition-transform duration-500 group-hover:translate-x-1">→</span></Link></Reveal>
          </div>
        </div>
      </section>

      <HomesStat />
      <CraftStats />
      <CitiesMap />

      {/* Mission & vision (lunarch / raumora) */}
      <section className="px-5 py-24 md:px-12 md:py-32">
        
        <Label>Our foundation</Label>
        <Heading text="What drives" accent="every project" />
        <div className="mt-16 grid gap-6 md:grid-cols-2">
          {[
            { h: "Our mission", p: "To design and execute furniture that fits each home perfectly, with honest pricing and a team that stays with you long after handover.", i: "/works/serene-art/cover.webp", alt: "Grey modular kitchen with an island and handleless tall units by THE FURN, Serene Art, Surat" },
            { h: "Our vision", p: "To make furniture designed around each home the normal way to furnish one.", i: "/works/island-axis/cover.webp", alt: "Island kitchen in grey stone with a breakfast counter and built-in ovens by THE FURN, Island Axis, Surat" },
          ].map((c, k) => (
            <Reveal key={c.h} delay={k * 0.15} className="h-full">
              <article className="group flex h-full flex-col overflow-hidden bg-sand">
                <div className="aspect-[16/10] overflow-hidden">
                  <Pic src={img(c.i, 1400)} alt={c.alt} sizes="(min-width: 768px) 50vw, 100vw" className="h-full w-full object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-105" />
                </div>
                <div className="flex-1 p-8 md:p-10">
                  <h3 className="text-3xl font-semibold tracking-tight md:text-4xl">{c.h}</h3>
                  <p className="mt-4 text-lg text-ink/70">{c.p}</p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Principles (prismae) */}
      <section className="bg-ink px-5 py-24 text-ivory md:px-12 md:py-32">
        
        <Label dark>Principles</Label>
        <Heading text="The ideas that shape" accent="every space" dark />
        <div className="mt-16 grid gap-px overflow-hidden bg-ivory/10 sm:grid-cols-2 lg:grid-cols-4">
          {principles.map((p, i) => (
            <Reveal key={p.t} delay={i * 0.1} className="group bg-ink p-8 transition-colors duration-500 hover:bg-walnut md:p-10">
              <span className="text-sm font-semibold text-brass">0{i + 1}</span>
              <h3 className="mt-12 text-2xl font-semibold tracking-tight">{p.t}</h3>
              <p className="mt-3 text-ivory/70">{p.d}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Hardware and material brands we work with */}
      <section className="px-5 py-24 md:px-12 md:py-32">
        <div className="flex flex-wrap items-end justify-between gap-8">
          <div>
            <Label>Our partners</Label>
            <Heading text="Brands we" accent="work with" />
          </div>
          <Reveal><p className="max-w-sm text-lg text-ink/70">Fittings, hardware and finishes from names we trust, so every drawer, hinge and surface lasts as long as the design.</p></Reveal>
        </div>
        {/* Two moving rows: the top one drifts left to right, the bottom one right to left. Hover pauses them. */}
        <Reveal className="-mx-5 mt-16 space-y-3 md:-mx-12">
          {[{ list: brands, dir: "reverse" }, { list: [...brands].reverse(), dir: "normal" }].map((row, r) => (
            <div key={r} className="brand-row overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
              <div className="flex w-max gap-3" style={{ animation: `marquee 38s linear infinite ${row.dir}` }}>
                {[...row.list, ...row.list].map((b, i) => (
                  <div key={i} aria-hidden={i >= row.list.length || undefined}
                    className="group flex h-28 w-56 shrink-0 items-center justify-center bg-white px-8 md:h-36 md:w-72 md:px-12">
                    <Pic src={`/brands/${b.f}.png`} alt={i < row.list.length ? `${b.n} logo` : ""} width={400} height={200} sizes="18rem"
                      className="h-12 w-full max-w-[180px] object-contain transition-transform duration-700 ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-110 md:h-16 md:max-w-[200px]" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </Reveal>
      </section>

      <StudioVisit />

      <StudioTestimonials />

      <Faqs name="the studio" faqs={studioFaqs} />

      {/* Journey timeline (lunarch) */}
      <section className="@container py-24 md:py-32">
        <div className="grid gap-12 px-5 md:px-[min(3rem,4vw)] @[48rem]:grid-cols-[1fr_2fr] @[48rem]:gap-x-[min(3rem,4vw)]">
          <div className="min-w-0 @[48rem]:sticky @[48rem]:top-32 @[48rem]:self-start">
            
            <Label>Our journey</Label>
            <Heading text="Moments that" accent="shaped us" />
          </div>
          <Journey />
        </div>
      </section>

      <FinalCta />
      <Footer />
    </main>
  );
}
