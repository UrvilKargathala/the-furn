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
        .withRules([
          "list",
          "listitem",
          "heading-order",
          "aria-allowed-attr",
          "aria-roles",
          "aria-required-children",
          "aria-required-parent",
          "aria-valid-attr",
          "aria-valid-attr-value",
        ])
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

    // Redundant link-wrapped card image uses empty alt
    const nextProjectImgAlt = await page.locator('a[data-cursor="Next"] img').getAttribute("alt");
    expect(nextProjectImgAlt).toBe("");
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
      expect(alt).toBe("");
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
    const guideImgAlts = await page.locator('main a[href^="/blog/"] img').evaluateAll((imgs) =>
      imgs.map((img) => img.getAttribute("alt")),
    );
    expect(guideImgAlts.length).toBeGreaterThan(0);
    for (const alt of guideImgAlts) {
      expect(alt).toBe("");
    }

    await page.goto("/blog/kitchen-layouts");
    await waitForPageReady(page);

    const nav = page.locator('nav[aria-label="Breadcrumb"]');
    await expect(nav.locator("ol > li")).toHaveCount(2);
    await expect(nav.locator('[aria-hidden="true"]', { hasText: "/" })).toHaveCount(1);
    await expect(nav.locator('[aria-current="page"]')).toHaveCount(1);

    // More articles cards render <h3> under <h2>
    expect(await page.locator('main a[href^="/blog/"] h3').count()).toBeGreaterThan(0);

    // Redundant link-wrapped related project card images use empty alt
    const relatedWorkAlts = await page.locator('main a[href^="/works/"] img').evaluateAll((imgs) =>
      imgs.map((img) => img.getAttribute("alt")),
    );
    expect(relatedWorkAlts.length).toBeGreaterThan(0);
    for (const alt of relatedWorkAlts) {
      expect(alt).toBe("");
    }
  });

  test("WorksFilter implements full WAI-ARIA Tabs pattern with keyboard navigation and live status", async ({ page }) => {
    await page.goto("/works");
    await waitForPageReady(page);

    const tablist = page.locator('[role="tablist"][aria-label="Filter projects"]');
    await expect(tablist).toHaveCount(1);

    const tabs = tablist.locator('button[role="tab"]');
    const count = await tabs.count();
    expect(count).toBeGreaterThan(1);

    const firstId = await tabs.first().getAttribute("id");
    const secondId = await tabs.nth(1).getAttribute("id");
    const lastId = await tabs.last().getAttribute("id");
    expect(firstId).toBeTruthy();
    expect(secondId).toBeTruthy();
    expect(lastId).toBeTruthy();

    for (let i = 0; i < count; i++) {
      await expect(tabs.nth(i)).toHaveAttribute("aria-controls", "works-filter-panel");
      await expect(tabs.nth(i)).toHaveAttribute("tabindex", i === 0 ? "0" : "-1");
      await expect(tabs.nth(i)).toHaveAttribute("aria-selected", i === 0 ? "true" : "false");
    }

    const panel = page.locator('#works-filter-panel[role="tabpanel"]');
    await expect(panel).toHaveCount(1);
    await expect(panel).toHaveAttribute("aria-labelledby", firstId!);
    expect(await panel.getAttribute("tabindex")).toBeNull();

    const status = page.locator('main [role="status"][aria-live="polite"]');
    await expect(status).toContainText(/Showing all \d+ projects?/);

    // ArrowRight moves focus and selection to second tab
    await tabs.first().focus();
    await page.keyboard.press("ArrowRight");
    await expect(tabs.nth(1)).toBeFocused();
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
    await expect(tabs.nth(1)).toHaveAttribute("tabindex", "0");
    await expect(tabs.first()).toHaveAttribute("aria-selected", "false");
    await expect(tabs.first()).toHaveAttribute("tabindex", "-1");
    await expect(panel).toHaveAttribute("aria-labelledby", secondId!);
    await expect(status).toContainText(/Showing \d+ projects? in /);

    // End jumps to last tab
    await page.keyboard.press("End");
    await expect(tabs.last()).toBeFocused();
    await expect(tabs.last()).toHaveAttribute("aria-selected", "true");
    await expect(tabs.last()).toHaveAttribute("tabindex", "0");
    await expect(panel).toHaveAttribute("aria-labelledby", lastId!);

    // ArrowRight wraps around from last tab to first tab
    await page.keyboard.press("ArrowRight");
    await expect(tabs.first()).toBeFocused();
    await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
    await expect(tabs.first()).toHaveAttribute("tabindex", "0");
    await expect(panel).toHaveAttribute("aria-labelledby", firstId!);

    // ArrowLeft wraps around from first tab to last tab
    await page.keyboard.press("ArrowLeft");
    await expect(tabs.last()).toBeFocused();
    await expect(tabs.last()).toHaveAttribute("aria-selected", "true");
    await expect(tabs.last()).toHaveAttribute("tabindex", "0");
    await expect(panel).toHaveAttribute("aria-labelledby", lastId!);

    // Home returns to first tab
    await page.keyboard.press("Home");
    await expect(tabs.first()).toBeFocused();
    await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
    await expect(tabs.first()).toHaveAttribute("tabindex", "0");
    await expect(panel).toHaveAttribute("aria-labelledby", firstId!);

    // WorkCard and Spotlight redundant link-wrapped photos use empty alt
    const cardImgAlts = await page.locator('main a[href^="/works/"] img').evaluateAll((imgs) =>
      imgs.map((img) => img.getAttribute("alt")),
    );
    expect(cardImgAlts.length).toBeGreaterThan(0);
    for (const alt of cardImgAlts) {
      expect(alt).toBe("");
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
