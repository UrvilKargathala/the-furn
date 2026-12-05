import type { Metadata } from "next";
import { pageMeta, webPageLd, breadcrumbLd, faqLd, JsonLd } from "../seo";
import { BUSINESS, SITE_URL, STATS } from "../content/site";
import { suratFaqs } from "../content/facts";
import { SuratView } from "./view";

// City page for the full offer (S1). THE FURN is a modular furniture provider, never described as an interior designer.
const page = {
  title: "Modular Furniture in Surat: Kitchens & Wardrobes",
  description: `Modular kitchens, wardrobes and furniture in Surat. Design and execution, experience since ${BUSINESS.experienceSince}. Visit our studio in Pal Gam to see more. +91 99256 18895`,
  path: "/surat",
};
export const metadata: Metadata = pageMeta(page);

const serviceLd = {
  "@context": "https://schema.org",
  "@type": "Service",
  "@id": `${SITE_URL}/surat#service`,
  name: "Modular Furniture in Surat",
  serviceType: "Modular furniture",
  url: `${SITE_URL}/surat`,
  description: "Modular kitchens, wardrobes, TV units, bedroom furniture and furniture for the whole home, designed and executed by THE FURN in Surat. Modules are made in our contracted factories in Pune and Mumbai, on German machinery, and installed by our own team.",
  provider: { "@id": `${SITE_URL}/#business` },
  areaServed: STATS.cities.map((name) => ({ "@type": "City", name })),
};

export default function Page() {
  return (
    <>
      <JsonLd data={webPageLd({ ...page, type: "WebPage", description: `THE FURN is a modular furniture provider in Pal Gam, Surat. Modular kitchens, wardrobes and furniture, design and execution. Experience since ${BUSINESS.experienceSince}.` })} />
      <JsonLd data={serviceLd} />
      <JsonLd data={breadcrumbLd([["Modular Furniture in Surat", page.path]])} />
      <JsonLd data={faqLd(suratFaqs, page.path)} />
      <SuratView />
    </>
  );
}
