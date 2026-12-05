import type { Metadata } from "next";
import { pageMeta, webPageLd, JsonLd } from "../seo";
import { StudioView } from "./view";

const page = {
  title: "About Our Modular Furniture Studio in Surat",
  description: "THE FURN, a modular furniture provider in Surat. Experience since 2004, THE FURN PROJECTS est. 2021. Our story, principles, finishes and hardware.",
  path: "/studio",
};
export const metadata: Metadata = pageMeta(page);

export default function Page() {
  return (
    <>
      <JsonLd data={webPageLd({ ...page, type: "AboutPage" })} />
      <StudioView />
    </>
  );
}
