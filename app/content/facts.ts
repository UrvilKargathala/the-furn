// Short, factual answers about THE FURN, used on several pages (key facts block, FAQs).
// Rulebook: no prices, no discounts, no "free site visit"; the only timeline is the 45-day delivery.
import { BUSINESS, CONTACT, STATS, formatCityList, formatCredentials, formatStudioHours, formatWarranty } from "./site";

const ADDRESS_SHORT = `${BUSINESS.street}, ${BUSINESS.city} ${BUSINESS.postalCode}`;

// Homepage "Common questions" (S3)
export const homeFaqs = [
  { q: "Where is THE FURN in Surat?", a: `${ADDRESS_SHORT}. The studio is open ${CONTACT.hours}, and closed on Sundays.` },
  { q: "Can I walk in to the studio?", a: `Walk-ins are welcome during studio hours. Visit our studio to see more, or call or WhatsApp ${CONTACT.phone.label} first.` },
  { q: "What does THE FURN do?", a: `THE FURN is a modular furniture provider. We design and execute modular kitchens, wardrobes, TV units, bedroom furniture, office furniture and furniture for the whole home. Design and execution is our core expertise. ${formatCredentials("clause")} Our studio is in Pal Gam, Surat, and we also serve ${formatCityList({ exclude: BUSINESS.city, conjunction: null })}.` },
  { q: "How does the process work?", a: "You visit the studio first. We then share the design and an itemised, fixed quote. Once you approve and pay an advance, we visit your site to measure. Modules are made in our contracted factories in Pune and Mumbai, on German machinery, and our own team installs them." },
  { q: "How long does delivery take?", a: "Delivery is 45 days from design sign-off to handover." },
  { q: "What materials and warranty do you use?", a: `Carcasses are BWP plywood. Hardware carries a ${formatWarranty()} warranty.` },
  { q: "How much will it cost?", a: "Every home is different, so there is no single price. After you visit the studio and share your details, we give you an itemised, fixed quote." },
];

// /studio "Visit the studio" rows (v3 sheet, 2b)
export const studioFacts: [string, string, string?][] = [
  ["Address", CONTACT.address, CONTACT.maps],
  ["Hours", formatStudioHours()],
  ["Phone and WhatsApp", CONTACT.phone.label, CONTACT.phone.href],
  ["Cities we work in", `Surat, our home base, and ${formatCityList({ exclude: BUSINESS.city })}.`],
  ["Experience", `${formatCredentials("short")} ${STATS.homes}+ homes delivered.`],
  ["Production", "Contracted factories in Pune and Mumbai, on German machinery. Installed by our own team."],
  ["Materials and warranty", `BWP plywood carcasses. ${formatWarranty()} hardware warranty.`],
  ["Delivery", "45 days from design sign-off to handover."],
];

// /studio FAQs (v3 sheet, 2d): visible text and FAQPage schema use these same words
export const studioFaqs = [
  { q: "Can I walk in without calling first?", a: `Yes. ${formatStudioHours({ walkIns: "sentence", closed: "sentence" })} If you would like us to have your details ready, call or WhatsApp ${CONTACT.phone.label} before you come.` },
  { q: "What will I see at the studio?", a: "Finishes, colour combinations and the hardware we recommend, so you can see and feel them before you decide. You can share the plan and photos of your home, and we will talk through your kitchen, wardrobes and furniture." },
  { q: "What happens after my studio visit?", a: "We share a scaled layout and 3D views, then an itemised, fixed quote. Once the quote is finalised and an advance is paid, we visit your site to measure and study it." },
  { q: "Which cities do you work in?", a: `Our studio is in Pal Gam, Surat, our home base. We also work in ${formatCityList({ exclude: BUSINESS.city })}.` },
];

// Trust strip under the homepage hero (S9): these four numbers only
export const trustStrip = [`${STATS.years}+ years of experience`, `${STATS.homes}+ homes`, `${formatWarranty()} hardware warranty`, "45-day delivery"];
