import Link from "next/link";
import { SmoothScroll, Reveal, BlurIn } from "../fx";
import { Label, Heading, Nav, Cta, Footer, PageHero, ArrowIcon } from "../ui";
import { Pic } from "../pic";
import { KeyFacts } from "../key-facts";
import { Faqs } from "../services/parts";
import { StudioTestimonials } from "../studio/testimonials";
import { services, processDetail } from "../content/services";
import { projects } from "../content/projects";
import { suratFaqs } from "../content/facts";
import { BUSINESS, CONTACT } from "../content/site";

// Finished projects shown as Surat projects (the studio itself is left out)
const suratWork = projects.filter((p) => p.l === "Surat" && p.cat !== "Studio").slice(0, 6);

export function SuratView() {
  return (
    <main>
      <SmoothScroll />
      <Nav light />
      <section className="px-5 pt-40 pb-16 md:px-12 md:pt-48">
        <PageHero label="Surat, Gujarat" lines={["Modular furniture", "in Surat"]} />
        <BlurIn delay={0.4}>
          <p className="mt-10 max-w-2xl text-lg text-ink/70">
            THE FURN is a modular furniture provider in Pal Gam, Surat. We design modular kitchens, wardrobes, TV units, bedroom furniture and furniture for the whole home, and manage the work from design to handover. Design and execution. Experience since {BUSINESS.experienceSince}. Walk-ins are welcome at our studio, {CONTACT.hours}. We also serve Mumbai, Navi Mumbai, Ahmedabad, Hyderabad and Pune.
          </p>
        </BlurIn>
      </section>

      <KeyFacts cityLink={false} />

      <section className="px-5 py-24 md:px-12 md:py-32">
        <Label>What we make</Label><Heading text="Modular kitchens, wardrobes" accent="and furniture" />
        <ul className="mt-12 border-b border-ink/15">
          {services.map((s) => (
            <li key={s.slug} className="border-t border-ink/15">
              <Link href={`/services/${s.slug}`} className="group flex items-center justify-between gap-6 py-6">
                <span><span className="block text-2xl font-semibold tracking-tight md:text-3xl">{s.t}</span><span className="mt-1 block text-ink/70">{s.short}</span></span>
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-ink/20 transition-transform duration-500 group-hover:rotate-45"><ArrowIcon /></span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-sand px-5 py-24 md:px-12 md:py-32">
        <Label>How a project works</Label><Heading text="Five clear steps," accent="one team" />
        <ol className="mt-12 grid gap-6 md:grid-cols-5">
          {processDetail.map((st, i) => (
            <Reveal key={st.t} delay={i * 0.06}>
              <li className="h-full bg-ivory p-6">
                <p className="text-4xl font-bold tracking-tighter text-brass">{String(i + 1).padStart(2, "0")}</p>
                <h3 className="mt-4 text-xl font-semibold tracking-tight">{st.t}</h3>
                <p className="mt-2 text-ink/70">{st.d}</p>
              </li>
            </Reveal>
          ))}
        </ol>
      </section>

      <section className="px-5 py-24 md:px-12 md:py-32">
        <Label>Our work in Surat</Label><Heading text="Homes we've designed" accent="in Surat" />
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {suratWork.map((p) => (
            <Link key={p.slug} href={`/works/${p.slug}`} className="group block">
              <div className="aspect-[4/3] overflow-hidden bg-ink">
                <Pic src={p.i} alt={`${p.c} by THE FURN, ${p.n}, Surat`} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="h-full w-full object-cover transition-transform duration-[1.2s] group-hover:scale-105" />
              </div>
              <p className="mt-4 text-sm font-semibold tracking-[0.15em] text-ink/65 uppercase">{p.c}</p>
              <h3 className="mt-1 text-2xl font-semibold tracking-tight">{p.n}</h3>
            </Link>
          ))}
        </div>
      </section>

      <StudioTestimonials />

      <Faqs name="Modular furniture in Surat" accent="modular furniture in Surat" faqs={suratFaqs} links={[{ t: "How a modular kitchen comes together", href: "/guides/modular-kitchen-process" }, { t: "Wardrobe planning", href: "/guides/wardrobe-planning" }]} />

      <Cta />
      <Footer />
    </main>
  );
}
