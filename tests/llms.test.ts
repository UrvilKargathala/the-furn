import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { SITE_URL } from "../app/content/site";
import { buildBusinessFacts, buildLlmsResponse, llmsUrl } from "../app/llms-shared";
import { GET as getLlms } from "../app/llms.txt/route";
import { GET as getLlmsFull } from "../app/llms-full.txt/route";

describe("llms shared helper", () => {
  it("builds absolute URLs from SITE_URL", () => {
    assert.equal(llmsUrl("/"), `${SITE_URL}/`);
    assert.equal(llmsUrl("/llms-full.txt"), `${SITE_URL}/llms-full.txt`);
  });

  it("renders fourteen canonical business fact bullets with complete wording and punctuation", () => {
    const facts = buildBusinessFacts();
    const lines = facts.split("\n");
    assert.equal(lines.length, 14);
    assert.ok(lines.every((l) => l.startsWith("- ")));
    assert.ok(
      facts.includes(
        "- What we do: modular furniture provider; design and execution of modular kitchens, wardrobes, TV units, bedroom and office furniture and furniture for the whole home, made to measure",
      ),
    );
    const experienceLine = lines.find((l) => l.startsWith("- Experience:"));
    assert.ok(experienceLine?.endsWith("."), "Experience line should end with a trailing period");
  });

  it("sets Cache-Control and caller-provided Content-Type headers", async () => {
    const res = buildLlmsResponse("hello", "text/plain; charset=utf-8");
    assert.equal(res.headers.get("Content-Type"), "text/plain; charset=utf-8");
    assert.equal(res.headers.get("Cache-Control"), "public, max-age=3600");
    assert.equal(await res.text(), "hello");
  });
});

describe("llms route handlers", () => {
  it("returns matching business facts, identical Cache-Control, and distinct Content-Type headers", async () => {
    const shortRes = getLlms();
    const fullRes = getLlmsFull();

    assert.equal(shortRes.headers.get("Content-Type"), "text/plain; charset=utf-8");
    assert.equal(fullRes.headers.get("Content-Type"), "text/markdown; charset=utf-8");
    assert.equal(shortRes.headers.get("Cache-Control"), "public, max-age=3600");
    assert.equal(fullRes.headers.get("Cache-Control"), "public, max-age=3600");

    const [shortBody, fullBody] = await Promise.all([shortRes.text(), fullRes.text()]);
    const expectedFacts = buildBusinessFacts();

    assert.ok(shortBody.includes(`## Key facts\n${expectedFacts}\n`));
    assert.ok(fullBody.includes(`## About the business\n${expectedFacts}\n`));
    assert.equal(/\n{3,}/.test(fullBody), false, "llms-full.txt should collapse 3+ consecutive newlines");
  });
});
