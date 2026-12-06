import type { Metadata } from "next";
import { pageMeta, webPageLd, JsonLd } from "../seo";
import { guides } from "../content/guides";
import { GuidesView } from "./view";

const page = {
  title: "Blog: Modular Kitchens, Wardrobes & Furniture",
  description: "Articles from THE FURN studio in Surat: kitchen layouts, shutter finishes, hardware, how a project comes together, and wardrobe planning.",
  path: "/blog",
};
export const metadata: Metadata = pageMeta(page);

export default function Page() {
  return (
    <>
      <JsonLd data={webPageLd({ ...page, type: "CollectionPage", items: guides.map((g) => ({ name: g.t, path: `/blog/${g.slug}` })) })} />
      <GuidesView />
    </>
  );
}
