import { BUSINESS, CONTACT } from "../content/site";
import { services, processDetail } from "../content/services";
import { projects, testimonials } from "../content/projects";
import { guides } from "../content/guides";
import { studioFaqs } from "../content/facts";
import { buildBusinessFacts, buildLlmsResponse, llmsUrl } from "../llms-shared";

// /llms-full.txt: the whole site as one plain Markdown document, so AI assistants can read every
// service, FAQ, project and client quote in a single request. /llms.txt is the short index.
// Built from the same content as the pages, so it never goes out of date.

export function GET() {
  const line = (label: string, v?: string) => (v ? `- ${label}: ${v}\n` : "");

  const serviceDocs = services.map((s) => `## ${s.t}

Page: ${llmsUrl(`/services/${s.slug}`)}

${s.short}

${s.intro.join("\n\n")}

${s.sections.map((sec) => `### ${sec.h}\n\n${sec.p.join("\n\n")}`).join("\n\n")}

### Options
${s.options.map((o) => `- **${o.t}:** ${o.d}`).join("\n")}

### What you get
${s.deliverables.map((d) => `- ${d}`).join("\n")}

### Common questions
${s.faqs.map((f) => `**${f.q}**\n${f.a}`).join("\n\n")}`).join("\n\n---\n\n");

  const projectDocs = projects.map((p) => `### ${p.n}

Page: ${llmsUrl(`/works/${p.slug}`)}
${line("Type", p.c)}${line("Location", p.l)}${line("Year", p.y)}${line("Area", p.area)}
${p.d}
${[p.overview, p.challenge && `Challenge: ${p.challenge}`, p.solution && `Solution: ${p.solution}`, p.result && `Result: ${p.result}`].filter(Boolean).join("\n\n")}
${p.features?.length ? `\nFeatures:\n${p.features.map((f) => `- ${f}`).join("\n")}` : ""}`).join("\n\n");

  const guideDocs = guides.map((g) => `## ${g.t}

Page: ${llmsUrl(`/blog/${g.slug}`)} · Updated ${g.updated}

**Short answer:** ${g.answer}

${g.sections.map((sec) => `### ${sec.h}\n\n${sec.p.join("\n\n")}${sec.list ? `\n\n${sec.list.map((l) => `- ${l}`).join("\n")}` : ""}`).join("\n\n")}

### Common questions
${g.faqs.map((f) => `**${f.q}**\n${f.a}`).join("\n\n")}`).join("\n\n---\n\n");

  const quotes = testimonials.filter((t) => !t.sample).map((t) => `> ${t.quote}\n>\n> — ${t.name}, ${t.role}, ${t.place}`).join("\n\n");

  const body = `# THE FURN: full site content

> ${BUSINESS.description}

Short index: ${llmsUrl("/llms.txt")}

## About the business
${buildBusinessFacts()}

## How we work
${processDetail.map((st, i) => `${i + 1}. **${st.t}:** ${st.d} You leave with: ${st.out}.`).join("\n")}

# Services

${serviceDocs}

# Blog

${guideDocs}

# Projects

${projectDocs}

# What clients say

${quotes}

# Visiting the studio

Page: ${llmsUrl("/studio")}

${studioFaqs.map((f) => `### ${f.q}\n\n${f.a}`).join("\n\n")}

# Contact

Visit our studio to see more: ${llmsUrl("/contact")} · ${CONTACT.phone.label} · ${CONTACT.email}. ${CONTACT.walkIns}.
`;
  return buildLlmsResponse(body.replace(/\n{3,}/g, "\n\n"), "text/markdown; charset=utf-8");
}
