import type { Metadata } from "next";
import { pageMeta, webPageLd, JsonLd } from "../seo";
import { Nav, Footer } from "@/components/sections";
import { BUSINESS, CONTACT } from "../content/site";

const page = {
  title: "Privacy Policy",
  description: `How ${BUSINESS.legalName} collects, uses and protects the details you share through our website, contact form and WhatsApp.`,
  path: "/privacy",
};
export const metadata: Metadata = pageMeta(page);

const UPDATED = "12 December 2026";

// Plain-language policy. Keep it in step with what the site and the WhatsApp agent actually do.
const sections: { h: string; p: (string | string[])[] }[] = [
  {
    h: "Who we are",
    p: [`This website and our WhatsApp number (${CONTACT.phone.label}) are run by ${BUSINESS.legalName}, Surat, Gujarat, India ("The Furn", "we"). This policy explains what we collect, why, and the choices you have.`],
  },
  {
    h: "What we collect",
    p: [[
      "Contact form: your name and phone number, and, if you choose to add them, your email, city, state, budget range and message. Vendors also share their company name and what they supply.",
      "WhatsApp: your WhatsApp number and profile name, the messages you send us, and any visit you book (type of visit, service, area, day and time slot).",
      "Website usage: pages visited and buttons tapped (for example call, email or WhatsApp links), collected through Google Analytics with cookies. This does not include your name or phone number.",
    ]],
  },
  {
    h: "How we use it",
    p: [[
      "To reply to your enquiry, arrange studio or site visits, send quotes and keep you updated on your project.",
      "To send visit reminders and follow-ups on WhatsApp about a visit you booked.",
      "To understand which pages are useful and improve the website.",
    ], "We do not sell your details, and we do not send marketing messages unless you ask us to."],
  },
  {
    h: "Our WhatsApp assistant",
    p: ["Our WhatsApp number is answered by an automated assistant together with our team. It shows a menu for booking visits and can answer typed questions using the information published on this website. To write those answers, your message is processed by Anthropic (the provider of the Claude AI model). Anthropic does not use these messages to train its models. A team member can take over any chat, and you can ask for a person at any time.",
      "Reply STOP at any time and the assistant will not message you again."],
  },
  {
    h: "Who we share it with",
    p: ["Only with services that help us run the business, and only what they need:", [
      "Meta (WhatsApp Business Platform), which carries WhatsApp messages.",
      "Anthropic, which processes typed WhatsApp questions to draft replies.",
      "Our own customer management system and our email provider (Resend), which receive contact form enquiries.",
      "Vercel, which hosts this website, and Google, which provides website analytics.",
    ], "We may also share information if the law requires it."],
  },
  {
    h: "Where it is stored and for how long",
    p: ["WhatsApp chats and bookings are stored on our own server in India. Enquiries are kept for as long as we need them to serve you and for our business records, after which they are deleted. You can ask us to delete your details sooner."],
  },
  {
    h: "Your choices",
    p: [`You can ask us what details we hold about you, correct them, or have them deleted. Write to ${CONTACT.email} or message us on WhatsApp. You can block analytics cookies in your browser settings without affecting the rest of the site.`],
  },
  {
    h: "Changes",
    p: ["If we change how we handle your details, we will update this page and the date below."],
  },
];

export default function Page() {
  return (
    <>
      <JsonLd data={webPageLd({ ...page, type: "WebPage" })} />
      <main>
        <Nav light />
        <article className="mx-auto max-w-3xl px-5 pt-40 pb-24 md:px-12 md:pt-48">
          <p className="text-xs font-semibold tracking-[0.25em] text-ink/65 uppercase">Legal</p>
          <h1 className="mt-4 text-5xl leading-[1.05] font-semibold tracking-tight md:text-7xl">Privacy Policy</h1>
          <p className="mt-6 text-ink/65">Last updated {UPDATED}</p>
          {sections.map((s) => (
            <section key={s.h} className="mt-12 border-t border-ink/15 pt-8">
              <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">{s.h}</h2>
              {s.p.map((b, i) => Array.isArray(b)
                ? <ul key={i} className="mt-4 list-disc space-y-2 pl-5 text-lg text-ink/75">{b.map((li) => <li key={li}>{li}</li>)}</ul>
                : <p key={i} className="mt-4 text-lg text-ink/75">{b}</p>)}
            </section>
          ))}
          <p className="mt-12 border-t border-ink/15 pt-8 text-lg text-ink/75">
            Questions? Email <a href={`mailto:${CONTACT.email}`} className="underline underline-offset-4">{CONTACT.email}</a> or call <a href={CONTACT.phone.href} className="underline underline-offset-4">{CONTACT.phone.label}</a>.
          </p>
        </article>
        <Footer />
      </main>
    </>
  );
}
