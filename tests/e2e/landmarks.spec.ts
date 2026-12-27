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

test.describe("PageShell landmarks and skip links (WCAG 2.2 SC 2.4.1 & SC 1.3.1)", () => {
  test.beforeEach(async ({ page }) => {
    await page.route((url) => url.hostname !== "127.0.0.1", (route) => route.abort());
    await page.route("**/api/contact", (route) => route.abort());
  });

  for (const route of CANONICAL_ROUTES) {
    test(`skip link is first Tab stop, visible on focus, and moves focus to #main-content on ${route}`, async ({ page }) => {
      await page.goto(route);
      await waitForPageReady(page);

      // Press Tab once on load: the skip link must be the first focusable control
      await page.keyboard.press("Tab");

      const skipLink = page.locator('a[href="#main-content"]');
      await expect(skipLink).toHaveCount(1);
      await expect(skipLink).toHaveText("Skip to main content");
      await expect(skipLink).toBeFocused();
      await expect(skipLink).toBeVisible();

      const box = await skipLink.boundingBox();
      expect(box, `Skip link should have a visible bounding box on ${route}`).not.toBeNull();
      expect(box!.width).toBeGreaterThan(80);
      expect(box!.height).toBeGreaterThanOrEqual(40);
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.y).toBeGreaterThanOrEqual(0);

      // Activating Enter moves focus directly to <main id="main-content">
      await page.keyboard.press("Enter");
      const activeId = await page.evaluate(() => ({
        tag: document.activeElement?.tagName,
        id: document.activeElement?.id,
      }));
      expect(activeId).toEqual({ tag: "MAIN", id: "main-content" });
    });

    test(`top-level landmarks and footer structure pass on ${route}`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== "desktop", "Landmark and axe-core checks run once under desktop project");
      await page.goto(route);
      await waitForPageReady(page);

      // Exactly one banner, one main, and one contentinfo landmark
      await expect(page.getByRole("banner")).toHaveCount(1);
      await expect(page.getByRole("main")).toHaveCount(1);
      await expect(page.getByRole("contentinfo")).toHaveCount(1);

      // <header> and site <footer> are siblings of <main>, not descendants
      const structure = await page.evaluate(() => {
        const main = document.querySelector("main#main-content");
        const header = document.querySelector("header");
        const footer = document.querySelector("footer:not(blockquote footer)");
        return {
          hasMain: Boolean(main),
          mainTabIndex: main?.getAttribute("tabindex"),
          headerInsideMain: Boolean(main && header && main.contains(header)),
          footerInsideMain: Boolean(main && footer && main.contains(footer)),
          sameParent: Boolean(main && header && footer && main.parentElement === header.parentElement && main.parentElement === footer.parentElement),
        };
      });

      expect(structure.hasMain).toBe(true);
      // Focusable only while the skip link is in use, so a click on text does not move focus here
      expect(structure.mainTabIndex).toBeNull();
      expect(structure.headerInsideMain).toBe(false);
      expect(structure.footerInsideMain).toBe(false);
      expect(structure.sameParent).toBe(true);

      // Nav exposes aria-label="Primary"
      await expect(page.locator('header nav[aria-label="Primary"]')).toHaveCount(1);

      // Footer exposes <h2> headings and labeled <nav> landmarks for Menu and Services
      const footer = page.getByRole("contentinfo");
      await expect(footer.locator("h2", { hasText: "Follow us" })).toHaveCount(1);
      await expect(footer.locator("h2", { hasText: "Menu" })).toHaveCount(1);
      await expect(footer.locator("h2", { hasText: "Services" })).toHaveCount(1);
      await expect(footer.locator("h2", { hasText: "Contact" })).toHaveCount(1);
      await expect(footer.getByRole("navigation", { name: "Menu" })).toHaveCount(1);
      await expect(footer.getByRole("navigation", { name: "Services" })).toHaveCount(1);

      // Axe-core landmark & bypass rules pass with 0 violations
      const results = await new AxeBuilder({ page })
        .withRules([
          "bypass",
          "landmark-one-main",
          "landmark-banner-is-top-level",
          "landmark-contentinfo-is-top-level",
          "landmark-main-is-top-level",
          "landmark-no-duplicate-banner",
          "landmark-no-duplicate-contentinfo",
          "landmark-no-duplicate-main",
          "landmark-unique",
        ])
        .analyze();

      const summary = results.violations.flatMap((v) =>
        v.nodes.map((n) => `[${v.id}] ${n.target.join(" ")}: ${n.failureSummary ?? v.help}`),
      );
      expect(results.violations, `Landmark/bypass violations on ${route}:\n${summary.join("\n")}`).toEqual([]);
    });
  }

  test("the header stays still while pages change", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Uses the desktop menu, so it runs once");
    // Record the name the browser gives the header during the page-change effect
    await page.addInitScript(() => {
      const names: string[] = [];
      Object.assign(window, { headerNames: names });
      const start = document.startViewTransition.bind(document);
      const read = () => names.push(getComputedStyle(document.querySelector("header")!).viewTransitionName);
      document.startViewTransition = ((arg: ViewTransitionUpdateCallback | { update: ViewTransitionUpdateCallback }) => {
        const update = typeof arg === "function" ? arg : arg.update;
        const wrapped = async () => { await update(); read(); };
        read();
        return start((typeof arg === "function" ? wrapped : { ...arg, update: wrapped }) as ViewTransitionUpdateCallback);
      }) as typeof document.startViewTransition;
    });
    await page.goto("/services");
    await waitForPageReady(page);
    await page.locator('header a[href="/works"]').first().click();
    await page.waitForURL("**/works");
    await expect.poll(() => page.evaluate(() => (window as unknown as { headerNames: string[] }).headerNames)).toEqual(["site-header", "site-header"]);
  });

  test("Tab continues from where the visitor clicked", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Mouse and keyboard check, so it runs once");
    await page.goto("/blog/kitchen-layouts");
    await waitForPageReady(page);
    const text = page.locator("main p").filter({ hasNot: page.locator("a") }).nth(4);
    await text.scrollIntoViewIfNeeded();
    await text.click();
    const clicked = await text.evaluate((e) => e.getBoundingClientRect().top + window.scrollY);
    await page.keyboard.press("Tab");
    const focused = await page.evaluate(() => document.activeElement!.getBoundingClientRect().top + window.scrollY);
    expect(focused).toBeGreaterThan(clicked);
  });

  for (const route of ["/services", "/privacy"]) {
    test(`skip link returns to the top while the page is still scrolling on ${route}`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== "desktop", "Uses a mouse wheel, so it runs once");
      // Smooth scrolling is only active when animations are allowed
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.goto(route);
      await waitForPageReady(page);
      await page.mouse.move(600, 400);
      await page.mouse.wheel(0, 1500);
      // Press it while the page is still gliding: that is when smooth scrolling can override the jump
      const scrollY = () => page.evaluate(() => Math.round(window.scrollY));
      await expect.poll(scrollY, { intervals: [50] }).toBeGreaterThan(300);
      await page.locator('a[href="#main-content"]').focus();
      await page.keyboard.press("Enter");
      await expect(page.locator("#main-content")).toBeFocused();
      await page.waitForTimeout(1500);
      expect(await scrollY()).toBeLessThan(5);
      expect(new URL(page.url()).hash).toBe("");
    });
  }

  test("404 not-found page renders standalone <main> without nested <main>", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Not-found check runs once under desktop project");
    await page.goto("/this-page-does-not-exist-404");
    await waitForPageReady(page);

    await expect(page.locator("main")).toHaveCount(1);
    await expect(page.locator("main main")).toHaveCount(0);
    await expect(page.locator("header")).toHaveCount(0);
    await expect(page.locator("footer")).toHaveCount(0);
  });
});
