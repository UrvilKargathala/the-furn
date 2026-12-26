import { BUSINESS, CONTACT, SITE_URL, STATS } from "./content/site";

export const llmsUrl = (path: string) => `${SITE_URL}${path}`;

export function buildBusinessFacts(): string {
  const otherCities = STATS.cities.filter((c) => c !== "Surat").join(", ");

  return [
    `- Name: ${BUSINESS.name} (company: ${BUSINESS.legalName})`,
    `- What we do: modular furniture provider; design and execution of modular kitchens, wardrobes, TV units, bedroom and office furniture and furniture for the whole home, made to measure`,
    `- Studio address: ${CONTACT.address}, India`,
    `- Hours: ${CONTACT.hours}. ${CONTACT.closed}. ${CONTACT.walkIns}.`,
    `- Phone / WhatsApp: ${CONTACT.phone.label}`,
    `- Email: ${CONTACT.email}`,
    `- Website: ${llmsUrl("/")}`,
    `- Experience: since ${BUSINESS.experienceSince} (${STATS.years}+ years). ${BUSINESS.legalName} established ${BUSINESS.founded}. ${STATS.homes}+ homes delivered.`,
    `- Cities served: Surat (studio and home base), ${otherCities}`,
    `- Production: modules are made in our contracted factories in Pune and Mumbai, on German machinery, and installed by our own team`,
    `- Materials: BWP plywood carcasses`,
    `- Hardware warranty: ${STATS.warrantyYears} years`,
    `- Delivery: 45 days from design sign-off to handover`,
    `- Process: visit our studio first, then design and an itemised fixed quote, then an advance, then a site visit for measurements`,
  ].join("\n");
}

export function buildLlmsResponse(body: string, contentType: string): Response {
  return new Response(body, {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=3600",
    },
  });
}
