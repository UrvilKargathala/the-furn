import type { Metadata } from "next";
import { pageMeta, webPageLd, JsonLd } from "../seo";
import { CONTACT } from "../content/site";
import { ContactView } from "./view";

const page = {
  title: "Contact Us: Visit Our Studio in Surat",
  description: `Call ${CONTACT.phone.label} or send your details. Visit our studio in Pal Gam, Surat, to see more. ${CONTACT.walkIns}, ${CONTACT.hours}.`,
  path: "/contact",
};
export const metadata: Metadata = pageMeta(page);

export default function Page() {
  return (
    <>
      <JsonLd data={webPageLd({ ...page, type: "ContactPage" })} />
      <ContactView />
    </>
  );
}
