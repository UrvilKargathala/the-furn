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

test.describe("Our story fits on a sideways phone", () => {
  test.beforeEach(async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Sets its own screen sizes, so it runs once");
    await page.route((url) => url.hostname !== "127.0.0.1", (route) => route.abort());
  });

  for (const [width, height] of [[568, 320], [667, 331], [844, 340], [932, 430]]) {
    test(`every chapter is fully visible at ${width}x${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      await waitForPageReady(page);

      // The panel is pinned to the screen, so anything taller than it is cut off
      const boxes = await page.locator("#about h3").evaluateAll((titles) =>
        titles.map((title) => {
          const panel = title.closest(".sticky")!.getBoundingClientRect();
          const area = title.parentElement!.parentElement!;
          const line = area.nextElementSibling!.getBoundingClientRect();
          // offsetTop ignores the fade-in movement
          const base = area.getBoundingClientRect().top;
          const first = title.previousElementSibling as HTMLElement;
          const last = title.nextElementSibling as HTMLElement;
          return {
            top: base + first.offsetTop - panel.top,
            bottom: base + last.offsetTop + last.offsetHeight - panel.top,
            line: line.top - panel.top,
            panel: panel.height,
          };
        }),
      );

      expect(boxes).toHaveLength(3);
      for (const box of boxes) {
        expect(box.top).toBeGreaterThanOrEqual(0);
        expect(box.bottom).toBeLessThanOrEqual(box.line);
        expect(box.line).toBeLessThan(box.panel);
      }
    });
  }
});
