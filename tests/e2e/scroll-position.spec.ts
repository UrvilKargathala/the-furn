import { expect, test, type Page } from "@playwright/test";

const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));
// Smooth scrolling marks <html> once the page's scripts are running
const ready = (page: Page) => page.waitForFunction(() => document.documentElement.classList.contains("lenis"));

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.route((url) => url.hostname !== "127.0.0.1", (route) => route.abort());
});

for (const route of ["/works", "/services/wardrobes", "/blog/kitchen-layouts"]) {
  test(`scrolling before the page is ready is not undone on ${route}`, async ({ page }) => {
    // Hold the scripts back, as a slow phone or connection would
    await page.route("**/_next/static/**/*.js", async (r) => {
      await new Promise((done) => setTimeout(done, 1200));
      await r.continue();
    });
    await page.goto(route, { waitUntil: "commit" });
    await page.locator("h1").first().waitFor();
    await page.evaluate(() => window.scrollTo({ top: 500, behavior: "instant" }));
    expect(await page.evaluate(() => document.documentElement.classList.contains("lenis"))).toBe(false);
    await ready(page);
    await page.waitForTimeout(300);
    expect(await scrollY(page)).toBeGreaterThan(450);
  });
}

for (const from of ["/works", "/privacy"]) {
  test(`links open the next page at the top, and Back returns to the same place, from ${from}`, async ({ page }) => {
    await page.goto(from);
    await page.waitForLoadState("networkidle");
    const link = page.locator('footer a[href="/process"]').first();
    await link.scrollIntoViewIfNeeded();
    await expect.poll(() => scrollY(page)).toBeGreaterThan(500);
    await link.click();
    await page.waitForURL("**/process");
    await expect.poll(() => scrollY(page)).toBe(0);
    await page.goBack();
    await page.waitForURL(`**${from}`);
    await expect.poll(() => scrollY(page)).toBeGreaterThan(500);
  });
}
