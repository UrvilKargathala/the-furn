// Short, factual answers about THE FURN, used on several pages (key facts block, FAQs).
// Rulebook: no prices, no discounts, no "free site visit"; the only timeline is the 45-day delivery.
import { BUSINESS, CONTACT, STATS } from "./site";

const ADDRESS_SHORT = `${BUSINESS.street}, ${BUSINESS.city} ${BUSINESS.postalCode}`;
const OTHER_CITIES = STATS.cities.filter((c) => c !== "Surat").join(", ");

// "THE FURN at a glance": same words on every page that shows it
export const keyFacts: [string, string, string?][] = [
  ["Studio", ADDRESS_SHORT, CONTACT.maps],
  ["Hours", `${CONTACT.hours}. ${CONTACT.closed}. ${CONTACT.walkIns}.`],
  ["Phone and WhatsApp", CONTACT.phone.label, CONTACT.phone.href],
  ["Experience", `Since ${BUSINESS.experienceSince}. ${BUSINESS.legalName} established ${BUSINESS.founded}. ${STATS.homes}+ homes delivered.`],
  ["Cities served", `Surat (studio and home base), ${OTHER_CITIES}`],
  ["Production", "Contracted factories in Pune and Mumbai, on German machinery. Installed by our own team."],
  ["Materials and warranty", `BWP plywood carcasses. ${STATS.warrantyYears}-year hardware warranty.`],
  ["Delivery", "45 days from design sign-off to handover"],
];

// Homepage "Common questions" (S3)
export const homeFaqs = [
  { q: "Where is THE FURN in Surat?", a: `${ADDRESS_SHORT}. The studio is open ${CONTACT.hours}, and closed on Sundays.` },
  { q: "Can I walk in to the studio?", a: `Walk-ins are welcome during studio hours. Visit our studio to see more, or call or WhatsApp ${CONTACT.phone.label} first.` },
  { q: "What does THE FURN do?", a: `THE FURN is a modular furniture provider. We design and execute modular kitchens, wardrobes, TV units, bedroom furniture, dining and crockery units and furniture for the whole home. Design and execution is our core expertise. Experience since ${BUSINESS.experienceSince}; ${BUSINESS.legalName} was established in ${BUSINESS.founded}. Our studio is in Pal Gam, Surat, and we also serve ${OTHER_CITIES}.` },
  { q: "How does the process work?", a: "You visit the studio first. We then share the design and an itemised, fixed quote. Once you approve and pay an advance, we visit your site to measure. Modules are made in our contracted factories in Pune and Mumbai, on German machinery, and our own team installs them." },
  { q: "How long does delivery take?", a: "Delivery is 45 days from design sign-off to handover." },
  { q: "What materials and warranty do you use?", a: `Carcasses are BWP plywood. Hardware carries a ${STATS.warrantyYears}-year warranty.` },
  { q: "How much will it cost?", a: "Every home is different, so there is no single price. After you visit the studio and share your details, we give you an itemised, fixed quote." },
];

// /surat FAQs (S1)
export const suratFaqs = [
  { q: "Do you provide modular furniture in Surat?", a: "Yes. THE FURN is a modular furniture provider in Pal Gam, Surat. We design modular kitchens, wardrobes, TV units, bedroom furniture and furniture for the whole home, and manage execution." },
  { q: "Where is the studio, and can I walk in?", a: `${ADDRESS_SHORT}. Walk-ins are welcome ${CONTACT.hours}. We are closed on Sundays. You can also call or WhatsApp ${CONTACT.phone.label}.` },
  { q: "Which cities do you serve?", a: `Our studio is in Pal Gam, Surat. We also serve ${OTHER_CITIES}.` },
  { q: "How does a project start?", a: "You visit the studio and see finishes, colour combinations and hardware. We then share a scaled layout and 3D views with an itemised, fixed quote. Once the quote is finalised and an advance is paid, we visit your site to measure." },
  { q: "How long does delivery take?", a: "Delivery is 45 days from design sign-off to handover." },
  { q: "Who makes the furniture?", a: "Modules are made in our contracted factories in Pune and Mumbai, on German machinery. Our own team installs them in your home." },
  { q: "What materials and warranty do you offer?", a: `Carcasses are BWP plywood. Hardware carries a ${STATS.warrantyYears}-year warranty.` },
];

// Trust strip under the homepage hero (S9): these four numbers only
export const trustStrip = [`${STATS.years}+ years of experience`, `${STATS.homes}+ homes`, `${STATS.warrantyYears}-year hardware warranty`, "45-day delivery"];
