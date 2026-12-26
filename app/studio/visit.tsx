// "Visit the studio": the studio's facts beside a photo of the studio (v3 sheet, 2b). Plain HTML so search engines and AI can read it.
import { Button, Pic } from "@/components/ui";
import { Reveal } from "@/components/motion";
import { studioFacts } from "../content/facts";
import { CONTACT } from "../content/site";

export function StudioVisit() {
  return (
    <section id="visit" aria-labelledby="visit-studio" className="bg-sand px-5 py-24 md:px-12 md:py-32">
      <div className="grid gap-12 lg:grid-cols-2 lg:gap-20">
        <div>
          <h2 id="visit-studio" className="text-4xl font-semibold tracking-tight md:text-6xl">Visit the studio</h2>
          <p className="mt-6 max-w-xl text-lg text-ink/75">See finishes, colour combinations and hardware in person, and share the details of your home. Walk-ins are welcome.</p>
          <dl className="mt-10">
            {studioFacts.map(([k, v, href]) => (
              <div key={k} className="grid gap-1 border-t border-ink/15 py-4 sm:grid-cols-[11rem_1fr] sm:gap-6">
                <dt className="text-sm font-semibold tracking-[0.12em] text-ink/65 uppercase">{k}</dt>
                <dd className="text-lg">{href ? <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="underline decoration-ink/50 underline-offset-4 hover:decoration-ink">{v}</a> : v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button href={CONTACT.maps}>Get directions ↗</Button>
            <Button href={CONTACT.phone.href} variant="outline">{`Call ${CONTACT.phone.label}`}</Button>
            <Button href={CONTACT.whatsappBooking} variant="outline">Book a visit on WhatsApp</Button>
          </div>
        </div>
        <Reveal className="lg:sticky lg:top-32 lg:self-start">
          <figure>
            <div className="aspect-[4/3] overflow-hidden bg-ivory">
              <Pic src="/works/studio-furn/01.webp" alt="Kitchen display with finish samples at THE FURN studio, Pal Gam, Surat" sizes="(min-width: 1024px) 50vw, 100vw" className="h-full w-full object-cover" />
            </div>
            <figcaption className="mt-4 flex flex-wrap items-center justify-between gap-3 text-ink/70">
              <span>Our studio in Pal Gam, Surat</span>
              <a href={CONTACT.maps} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-4">Get directions ↗</a>
            </figcaption>
          </figure>
        </Reveal>
      </div>
    </section>
  );
}
