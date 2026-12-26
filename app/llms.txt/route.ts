import { BUSINESS, CONTACT } from "../content/site";
import { services, processDetail } from "../content/services";
import { projects } from "../content/projects";
import { guides } from "../content/guides";
import { buildBusinessFacts, buildLlmsResponse, llmsUrl } from "../llms-shared";

// /llms.txt: a plain-text summary of the business for AI assistants (ChatGPT, Claude, Perplexity...).
// Built from the same content as the pages, so it never goes out of date.
export function GET() {
  const body = `# THE FURN

> ${BUSINESS.description}

Full content of every page in one file: ${llmsUrl("/llms-full.txt")}

## Key facts
${buildBusinessFacts()}

## Services
${services.map((s) => `- [${s.t}](${llmsUrl(`/services/${s.slug}`)}): ${s.short} Options: ${s.options.map((o) => o.t).join(", ")}.`).join("\n")}

## How we work
${processDetail.map((st, i) => `${i + 1}. ${st.t}: ${st.d}`).join("\n")}

## Common questions
${services.map((s) => `### ${s.t} ([full page](${llmsUrl(`/services/${s.slug}#faq`)}))\n${s.faqs.map((f) => `- **${f.q}** ${f.a}`).join("\n")}`).join("\n\n")}

## Blog
${guides.map((g) => `- [${g.t}](${llmsUrl(`/blog/${g.slug}`)}): ${g.answer}`).join("\n")}

## Projects
${projects.map((p) => `- [${p.n}](${llmsUrl(`/works/${p.slug}`)}): ${p.c}${p.l ? `, ${p.l}` : ""}${p.y ? `, ${p.y}` : ""}. ${p.d}`).join("\n")}

## Pages
- [Home](${llmsUrl("/")})
- [Services](${llmsUrl("/services")})
- [Our work](${llmsUrl("/works")})
- [Our process](${llmsUrl("/process")})
- [Blog](${llmsUrl("/blog")})
- [Studio](${llmsUrl("/studio")}): address, map, hours, walk-ins and the cities we work in.
- [Contact and studio visits](${llmsUrl("/contact")}): ${CONTACT.phone.label} · ${CONTACT.email}
- Visit our studio to see more. ${CONTACT.phone.label}
`;
  return buildLlmsResponse(body, "text/plain; charset=utf-8");
}
