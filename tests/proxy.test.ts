import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { config, proxy } from "../proxy";

function makeRequest(pathname: string) {
  return new NextRequest(`https://www.thefurn.co${pathname}`);
}

describe("proxy route slug validation", () => {
  it("passes through valid known work and service slugs", () => {
    for (const pathname of [
      "/works/serene-art",
      "/works/serene%2Dart",
      "/services/modular-kitchens",
      "/services/wardrobes",
      "/blog/kitchen-layouts",
    ]) {
      const res = proxy(makeRequest(pathname));
      assert.equal(res.status, 200, `Expected 200 for ${pathname}`);
      assert.equal(res.headers.get("x-middleware-next"), "1", `Expected next() for ${pathname}`);
      assert.equal(res.headers.get("x-middleware-rewrite"), null, `Expected no rewrite for ${pathname}`);
    }
  });

  it("rewrites valid unknown slugs to /__not-found with HTTP 404", () => {
    for (const pathname of ["/works/nonexistent-slug-check", "/services/nonexistent-slug-check", "/blog/nonexistent-slug-check"]) {
      const res = proxy(makeRequest(pathname));
      assert.equal(res.status, 404, `Expected 404 for ${pathname}`);
      assert.equal(
        res.headers.get("x-middleware-rewrite"),
        "https://www.thefurn.co/__not-found",
        `Expected rewrite to /__not-found for ${pathname}`,
      );
    }
  });

  it("runs on every section it checks", () => {
    assert.deepEqual(config.matcher, ["/works/:slug", "/services/:slug", "/blog/:slug"]);
  });

  it("rewrites malformed percent-encoded slugs to /__not-found with HTTP 404 without throwing URIError", () => {
    const malformedPaths = [
      "/works/%E0%A4%A",
      "/services/%ZZ",
      "/works/test%",
      "/services/%",
      "/works/%2",
      "/services/%E0%A4%A",
    ];

    for (const pathname of malformedPaths) {
      const res = proxy(makeRequest(pathname));
      assert.equal(res.status, 404, `Expected 404 for malformed path ${pathname}`);
      assert.equal(
        res.headers.get("x-middleware-rewrite"),
        "https://www.thefurn.co/__not-found",
        `Expected rewrite to /__not-found for malformed path ${pathname}`,
      );
    }
  });
});
