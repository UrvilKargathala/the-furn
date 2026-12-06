import type { Metadata } from "next";
import { pageMeta, webPageLd, faqLd, JsonLd } from "../seo";
import { studioFaqs } from "../content/facts";
import { SITE_URL } from "../content/site";
import { StudioView } from "./view";

const page = {
  title: "Our Studio in Pal Gam, Surat: Modular Furniture",
  description: "Visit THE FURN studio in Pal Gam, Surat, to see finishes and hardware for modular kitchens, wardrobes and furniture. Walk-ins welcome, Monday to Saturday.",
  path: "/studio",
};
export const metadata: Metadata = pageMeta(page);

export default function Page() {
  return (
    <>
      <JsonLd data={{ ...webPageLd({ ...page, type: "AboutPage" }), mainEntity: { "@id": `${SITE_URL}/#business` } }} />
      <JsonLd data={faqLd(studioFaqs, "/studio")} />
      <StudioView />
    </>
  );
}
