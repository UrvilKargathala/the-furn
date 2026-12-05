import type { Metadata } from "next";
import { pageMeta, webPageLd, JsonLd } from "../seo";
import { ProcessView } from "./view";

const page = {
  title: "Our Process: From Studio Visit to Handover",
  description: "Studio visit, design and fixed quote, advance then site visit, production in contracted factories, installation. 45 days from design sign-off to handover.",
  path: "/process",
};
export const metadata: Metadata = pageMeta(page);

export default function Page() {
  return (
    <>
      <JsonLd data={webPageLd({ ...page, type: "WebPage" })} />
      <ProcessView />
    </>
  );
}
