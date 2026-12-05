// "THE FURN at a glance": a plain fact list (S2). Plain HTML so search engines and AI assistants can lift it as is.
import { keyFacts } from "./content/facts";
import Link from "next/link";
import { CONTACT } from "./content/site";

export function KeyFacts({ dark = false, cityLink = true }: { dark?: boolean; cityLink?: boolean }) {
  const muted = dark ? "text-ivory/65" : "text-ink/65";
  const line = dark ? "border-ivory/15" : "border-ink/15";
  return (
    <section aria-labelledby="key-facts" className={`px-5 py-16 md:px-12 md:py-20 ${dark ? "bg-ink text-ivory" : "bg-sand"}`}>
      <div className="grid gap-10 md:grid-cols-[1fr_2fr] md:gap-20">
        <div>
          <h2 id="key-facts" className="text-3xl font-semibold tracking-tight md:text-5xl">THE FURN at a glance</h2>
          <p className="mt-6 text-lg">
            <strong className="font-semibold">Visit our studio to see <em>more</em>.</strong>{" "}
            <a href={CONTACT.phone.href} className="whitespace-nowrap underline underline-offset-4">{CONTACT.phone.label}</a>
          </p>
          {cityLink && <p className="mt-4"><Link href="/surat" className={`font-semibold underline underline-offset-4 ${muted}`}>Modular furniture in Surat →</Link></p>}
        </div>
        <dl>
          {keyFacts.map(([k, v, href]) => (
            <div key={k} className={`grid gap-1 border-t py-4 sm:grid-cols-[12rem_1fr] sm:gap-6 ${line}`}>
              <dt className={`text-sm font-semibold tracking-[0.12em] uppercase ${muted}`}>{k}</dt>
              <dd className="text-lg">{href ? <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="hover:underline underline-offset-4">{v}</a> : v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
