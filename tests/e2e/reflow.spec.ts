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
  // Wait for the home intro loader overlay if present
  await page
    .waitForFunction(
      () => !document.querySelector(".fixed.inset-0.z-\\[100\\]"),
      undefined,
      { timeout: 5_000 },
    )
    .catch(() => {});
}

test.describe("No sideways scrolling on very small phones (WCAG 2.2 SC 1.4.10)", () => {
  test.beforeEach(async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Reflow suite sets explicit viewports once under desktop project");
    await page.route((url) => url.hostname !== "127.0.0.1", (route) => route.abort());
    await page.route("**/api/contact", (route) => route.abort());
  });

  for (const route of CANONICAL_ROUTES) {
    test(`no horizontal overflow at 320x568 on ${route}`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 568 });
      await page.goto(route);
      await waitForPageReady(page);

      const { scrollWidth, innerWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));

      expect(
        scrollWidth,
        `${route} overflowed horizontally at 320x568 (scrollWidth=${scrollWidth}, innerWidth=${innerWidth})`,
      ).toBeLessThanOrEqual(innerWidth);
    });
  }
});
