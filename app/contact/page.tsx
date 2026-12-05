import type { Metadata } from "next";
import { pageMeta, webPageLd, JsonLd } from "../seo";
import { ContactView } from "./view";

const page = {
  title: "Contact Us: Visit Our Studio in Surat",
  description: "Call +91 99256 18895 or send your details. Visit our studio in Pal Gam, Surat, to see more. Walk-ins welcome, Monday to Saturday, 10 am to 7 pm.",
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
