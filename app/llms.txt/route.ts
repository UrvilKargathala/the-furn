import { BUSINESS, CONTACT, SITE_URL, STATS } from "../content/site";
import { services, processDetail } from "../content/services";
import { projects } from "../content/projects";
import { guides } from "../content/guides";

// /llms.txt: a plain-text summary of the business for AI assistants (ChatGPT, Claude, Perplexity...).
// Built from the same content as the pages, so it never goes out of date.
export function GET() {
  const url = (p: string) => `${SITE_URL}${p}`;
  const body = `# THE FURN

> ${BUSINESS.description}

Full content of every page in one file: ${url("/llms-full.txt")}

## Key facts
- Name: THE FURN (company: ${BUSINESS.legalName})
- What we do: modular furniture provider; design and execution of modular kitchens, wardrobes, office furniture and furniture for the whole home
- Studio address: ${CONTACT.address}, India
- Hours: ${CONTACT.hours}. ${CONTACT.closed}. ${CONTACT.walkIns}.
- Phone / WhatsApp: ${CONTACT.phone.label}
- Email: ${CONTACT.email}
- Website: ${SITE_URL}/
- Experience: since ${BUSINESS.experienceSince} (${STATS.years}+ years). ${BUSINESS.legalName} established ${BUSINESS.founded}. ${STATS.homes}+ homes delivered.
- Cities served: Surat (studio and home base), ${STATS.cities.filter((c) => c !== "Surat").join(", ")}
- Production: modules are made in our contracted factories in Pune and Mumbai, on German machinery, and installed by our own team
- Materials: BWP plywood carcasses
- Hardware warranty: ${STATS.warrantyYears} years
- Delivery: 45 days from design sign-off to handover
- Process: visit our studio first, then design and an itemised fixed quote, then an advance, then a site visit for measurements

## Services
${services.map((s) => `- [${s.t}](${url(`/services/${s.slug}`)}): ${s.short} Options: ${s.options.map((o) => o.t).join(", ")}.`).join("\n")}

## How we work
${processDetail.map((st, i) => `${i + 1}. ${st.t}: ${st.d}`).join("\n")}

## Common questions
${services.map((s) => `### ${s.t} ([full page](${url(`/services/${s.slug}#faq`)}))\n${s.faqs.map((f) => `- **${f.q}** ${f.a}`).join("\n")}`).join("\n\n")}

## Blog
${guides.map((g) => `- [${g.t}](${url(`/blog/${g.slug}`)}): ${g.answer}`).join("\n")}

## Projects
${projects.map((p) => `- [${p.n}](${url(`/works/${p.slug}`)}): ${p.c}${p.l ? `, ${p.l}` : ""}${p.y ? `, ${p.y}` : ""}. ${p.d}`).join("\n")}

## Pages
- [Home](${url("/")})
- [Services](${url("/services")})
- [Our work](${url("/works")})
- [Our process](${url("/process")})
- [Blog](${url("/blog")})
- [Studio](${url("/studio")}): address, map, hours, walk-ins and the cities we work in.
- [Contact and studio visits](${url("/contact")}): ${CONTACT.phone.label} · ${CONTACT.email}
- Visit our studio to see more. ${CONTACT.phone.label}
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
