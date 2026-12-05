import type { Metadata } from "next";
import { pageMeta, webPageLd, JsonLd } from "../seo";
import { services } from "../content/services";
import { ServicesView } from "./view";

const page = {
  title: "Modular Furniture Services in Surat",
  description: "Modular kitchens, wardrobes, TV units, bedroom and dining furniture in Surat, designed and executed by one team.",
  path: "/services",
};
export const metadata: Metadata = pageMeta(page);

export default function Page() {
  return (
    <>
      <JsonLd data={webPageLd({ ...page, type: "CollectionPage", items: services.map((s) => ({ name: s.t, path: `/services/${s.slug}` })) })} />
      <ServicesView />
    </>
  );
}
