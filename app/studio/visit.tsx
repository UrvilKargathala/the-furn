// "Visit the studio": the studio's facts beside the map (v3 sheet, 2b). Plain HTML so search engines and AI can read it.
import { studioFacts } from "../content/facts";
import { BUSINESS, CONTACT } from "../content/site";
import { Reveal } from "../fx";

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
                <dd className="text-lg">{href ? <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="underline-offset-4 hover:underline">{v}</a> : v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={CONTACT.maps} target="_blank" rel="noreferrer" className="btn-fill btn-fill-brass inline-flex min-h-11 items-center rounded-full bg-ink px-6 font-semibold text-ivory">Open in Google Maps ↗</a>
            <a href={CONTACT.phone.href} className="inline-flex min-h-11 items-center rounded-full border border-ink/25 px-6 font-semibold hover:border-ink">Call {CONTACT.phone.label}</a>
          </div>
        </div>
        <Reveal className="lg:sticky lg:top-32 lg:self-start">
          <a href={CONTACT.maps} target="_blank" rel="noreferrer" aria-label="Open our studio in Google Maps" className="group relative block aspect-[4/3] overflow-hidden bg-ivory">
            <iframe title="Map showing THE FURN studio in Pal Gam, Surat" loading="lazy" referrerPolicy="no-referrer-when-downgrade" tabIndex={-1}
              src={`https://www.google.com/maps?q=${BUSINESS.geo.lat},${BUSINESS.geo.lng}&z=16&output=embed`} className="pointer-events-none h-full w-full border-0 grayscale-[35%]" />
          </a>
        </Reveal>
      </div>
    </section>
  );
}
