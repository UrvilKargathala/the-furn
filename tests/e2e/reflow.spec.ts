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

test.describe("Reflow and 200% text resize (WCAG 2.2 SC 1.4.10 & SC 1.4.4)", () => {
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

    test(`no horizontal overflow at 1280x800 with 200% root font size on ${route}`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(route);
      await waitForPageReady(page);
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await page.waitForTimeout(150);

      const { scrollWidth, innerWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));

      expect(
        scrollWidth,
        `${route} overflowed horizontally at 200% text size (scrollWidth=${scrollWidth}, innerWidth=${innerWidth})`,
      ).toBeLessThanOrEqual(innerWidth);
    });
  }

  test("home story chapters do not clip text or overlap progress bar at 200% text size", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await waitForPageReady(page);
    await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    await page.waitForTimeout(150);

    const check = await page.evaluate(() => {
      const container = document.querySelector("[data-story-chapters]");
      const progress = document.querySelector("[data-story-progress]");
      if (!container || !progress) {
        return { found: false as const };
      }
      const containerRect = container.getBoundingClientRect();
      const progressRect = progress.getBoundingClientRect();
      const chapters = Array.from(container.children).map((el, index) => {
        const rect = el.getBoundingClientRect();
        return {
          index,
          scrollHeight: el.scrollHeight,
          clientHeight: el.clientHeight,
          bottom: rect.bottom,
        };
      });
      return {
        found: true as const,
        containerBottom: containerRect.bottom,
        progressTop: progressRect.top,
        chapters,
      };
    });

    expect(check.found, "Expected [data-story-chapters] and [data-story-progress] on /").toBe(true);
    if (!check.found) return;

    expect(
      check.containerBottom,
      `Story chapters container overlapped progress bar (containerBottom=${check.containerBottom}, progressTop=${check.progressTop})`,
    ).toBeLessThanOrEqual(check.progressTop + 1);

    expect(check.chapters.length).toBeGreaterThan(0);
    for (const ch of check.chapters) {
      expect(
        ch.scrollHeight,
        `Chapter ${ch.index + 1} clipped vertically (scrollHeight=${ch.scrollHeight}, clientHeight=${ch.clientHeight})`,
      ).toBeLessThanOrEqual(ch.clientHeight);
      expect(
        ch.bottom,
        `Chapter ${ch.index + 1} overlapped the progress bar (chapterBottom=${ch.bottom}, progressTop=${check.progressTop})`,
      ).toBeLessThanOrEqual(check.progressTop + 1);
    }
  });
});
