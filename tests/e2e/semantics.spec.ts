import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const CANONICAL_ROUTES = [
  "/",
  "/works",
  "/works/serene-art",
  "/services",
  "/services/modular-kitchens",
  "/studio",
  "/process",
  "/contact",
  "/blog",
  "/blog/kitchen-layouts",
  "/privacy",
] as const;

async function waitForPageReady(page: Page) {
  await page.waitForLoadState("networkidle");
  await page
    .waitForFunction(
      () => !document.querySelector(".fixed.inset-0.z-\\[100\\]"),
      undefined,
      { timeout: 5_000 },
    )
    .catch(() => {});
}

test.describe("Semantic markup and ARIA structure (WCAG 2.2 A/AA)", () => {
  test.beforeEach(async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Semantic markup checks run once under desktop project");
    await page.route((url) => url.hostname !== "127.0.0.1", (route) => route.abort());
    await page.route("**/api/contact", (route) => route.abort());
  });

  for (const route of CANONICAL_ROUTES) {
    test(`axe-core reports 0 structural violations on ${route}`, async ({ page }) => {
      await page.goto(route);
      await waitForPageReady(page);

      const results = await new AxeBuilder({ page })
        .withRules(["list", "listitem", "heading-order", "aria-allowed-attr"])
        .analyze();

      const summary = results.violations.flatMap((v) =>
        v.nodes.map((n) => `[${v.id}] ${n.target.join(" ")}: ${n.failureSummary ?? v.help}`),
      );

      expect(results.violations, `Semantic violations on ${route}:\n${summary.join("\n")}`).toEqual([]);
    });
  }

  test("WorkDetailView nests <li> directly under <ul> and uses Breadcrumb", async ({ page }) => {
    await page.goto("/works/serene-art");
    await waitForPageReady(page);

    // Breadcrumb semantics
    const nav = page.locator('nav[aria-label="Breadcrumb"]');
    await expect(nav).toHaveCount(1);
    await expect(nav.locator("ol > li")).toHaveCount(2);
    await expect(nav.locator('[aria-hidden="true"]', { hasText: "/" })).toHaveCount(1);
    await expect(nav.locator('[aria-current="page"]')).toHaveText("Serene Art");

    // Valid list nesting in Key features section
    const invalidListChildren = await page.evaluate(() => {
      const lists = Array.from(document.querySelectorAll("main ul"));
      return lists.flatMap((ul) =>
        Array.from(ul.children)
          .filter((child) => child.tagName !== "LI")
          .map((child) => child.tagName),
      );
    });
    expect(invalidListChildren).toEqual([]);

    // Card photos keep their descriptions: Google Images reads them
    const nextProjectImgAlt = await page.locator('a[data-cursor="Next"] img').getAttribute("alt");
    expect(nextProjectImgAlt).toBeTruthy();
  });

  test("ServicesView and ServiceDetailView maintain continuous heading hierarchy and Breadcrumb", async ({ page }) => {
    await page.goto("/services");
    await waitForPageReady(page);

    const cardHeadings = page.locator('main a[href^="/services/"] h2');
    expect(await cardHeadings.count()).toBeGreaterThan(0);
    expect(await page.locator('main a[href^="/services/"] h3').count()).toBe(0);

    const serviceImgAlts = await page.locator('main a[href^="/services/"] img').evaluateAll((imgs) =>
      imgs.map((img) => img.getAttribute("alt")),
    );
    expect(serviceImgAlts.length).toBeGreaterThan(0);
    for (const alt of serviceImgAlts) {
      expect(alt).toBeTruthy();
    }

    await page.goto("/services/modular-kitchens");
    await waitForPageReady(page);

    const nav = page.locator('nav[aria-label="Breadcrumb"]');
    await expect(nav.locator("ol > li")).toHaveCount(2);
    await expect(nav.locator('[aria-hidden="true"]', { hasText: "/" })).toHaveCount(1);
    await expect(nav.locator('[aria-current="page"]')).toHaveCount(1);
    expect(await page.locator('main a[href^="/services/"] h3').count()).toBeGreaterThan(0);
  });

  test("GuidesView and GuideView maintain heading hierarchy, Breadcrumb, and card photo descriptions", async ({ page }) => {
    await page.goto("/blog");
    await waitForPageReady(page);

    expect(await page.locator('main a[href^="/blog/"] h2').count()).toBeGreaterThan(0);

    await page.goto("/blog/kitchen-layouts");
    await waitForPageReady(page);

    const nav = page.locator('nav[aria-label="Breadcrumb"]');
    await expect(nav.locator("ol > li")).toHaveCount(2);
    await expect(nav.locator('[aria-hidden="true"]', { hasText: "/" })).toHaveCount(1);
    await expect(nav.locator('[aria-current="page"]')).toHaveCount(1);

    // More articles cards render <h3> under <h2>
    expect(await page.locator('main a[href^="/blog/"] h3').count()).toBeGreaterThan(0);

    // Card photos keep their descriptions
    const relatedWorkAlts = await page.locator('main a[href^="/works/"] img').evaluateAll((imgs) =>
      imgs.map((img) => img.getAttribute("alt")),
    );
    for (const alt of relatedWorkAlts) {
      expect(alt).toBeTruthy();
    }
  });

  test("WorksFilter uses native toggle buttons in a labeled group with live status announcements", async ({ page }) => {
    await page.goto("/works");
    await waitForPageReady(page);

    const group = page.locator('[role="group"][aria-label="Filter projects"]');
    await expect(group).toHaveCount(1);
    await expect(page.locator('[role="tablist"]')).toHaveCount(0);

    const buttons = group.locator('button[type="button"]');
    const count = await buttons.count();
    expect(count).toBeGreaterThan(1);

    await expect(buttons.first()).toHaveAttribute("aria-pressed", "true");
    await expect(buttons.nth(1)).toHaveAttribute("aria-pressed", "false");

    // The keyboard outline reaches 6px outside a button, so the scrolling row must not cut it off
    await expect(group).toHaveCSS("overflow-x", "visible");
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(group).toHaveCSS("padding-top", "8px");
    await page.setViewportSize({ width: 1440, height: 900 });

    const status = page.locator('main [role="status"][aria-live="polite"]');
    await expect(status).toContainText(/Showing all \d+ projects?/);

    await buttons.nth(1).click();
    await expect(buttons.nth(1)).toHaveAttribute("aria-pressed", "true");
    await expect(buttons.first()).toHaveAttribute("aria-pressed", "false");
    await expect(status).toContainText(/Showing \d+ projects? in /);

    // WorkCard and Spotlight photos keep their descriptions
    const cardImgAlts = await page.locator('main a[href^="/works/"] img').evaluateAll((imgs) =>
      imgs.map((img) => img.getAttribute("alt")),
    );
    expect(cardImgAlts.length).toBeGreaterThan(0);
    for (const alt of cardImgAlts) {
      expect(alt).toBeTruthy();
    }
  });

  test("Studio review cards show the keyboard outline", async ({ page }) => {
    await page.goto("/studio");
    await waitForPageReady(page);

    const cards = page.locator("figure:has(> button[aria-pressed])");
    expect(await cards.count()).toBeGreaterThan(1);
    await cards.nth(0).locator("> button").focus();
    await page.keyboard.press("Tab");
    await expect(cards.nth(1).locator("> button")).toBeFocused();
    await expect(cards.nth(1)).toHaveCSS("outline-style", "solid");
    await expect(cards.nth(0)).toHaveCSS("outline-style", "none");
  });

  test("Footer social icon SVGs carry aria-hidden=\"true\"", async ({ page }) => {
    await page.goto("/");
    await waitForPageReady(page);

    const svgs = page.locator("footer ul a svg");
    const count = await svgs.count();
    expect(count).toBeGreaterThanOrEqual(4);
    for (let i = 0; i < count; i++) {
      await expect(svgs.nth(i)).toHaveAttribute("aria-hidden", "true");
    }
  });
});
