import { NextResponse, type NextRequest } from "next/server";
import { guides } from "./app/content/guides";
import { projects } from "./app/content/projects";
import { services } from "./app/content/services";

// Project, service and blog pages stream (so navigation is instant), which means a missing slug can't
// change the status code mid-render. Catch unknown slugs here first so they get a real 404.
const known = {
  works: new Set(projects.map((p) => p.slug)),
  services: new Set(services.map((s) => s.slug)),
  blog: new Set(guides.map((g) => g.slug)),
};

function safeDecodeSlug(slug: string): string | null {
  try {
    return decodeURIComponent(slug);
  } catch (err) {
    if (err instanceof URIError) {
      return null;
    }
    throw err;
  }
}

export function proxy(req: NextRequest) {
  const [, section, slug] = req.nextUrl.pathname.split("/") as [string, keyof typeof known, string];
  if (slug) {
    const decoded = safeDecodeSlug(slug);
    if (decoded === null || !known[section]?.has(decoded)) {
      return NextResponse.rewrite(new URL("/__not-found", req.url), { status: 404 });
    }
  }
  return NextResponse.next();
}

export const config = { matcher: ["/works/:slug", "/services/:slug", "/blog/:slug"] };
