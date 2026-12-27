import { expect, test, type Page } from "@playwright/test";

const GLOBE = 'canvas[aria-label^="Globe showing the cities"]';
const cityButton = (page: Page, name: string) => page.locator(`section:has(${GLOBE})`).getByRole("button", { name, exact: true });

// Count how often the globe is drawn
async function openStudio(page: Page) {
  await page.route((url) => url.hostname !== "127.0.0.1", (route) => route.abort());
  await page.addInitScript(() => {
    const draws = { count: 0 };
    Object.assign(window, { globeDraws: draws });
    const put = CanvasRenderingContext2D.prototype.putImageData;
    CanvasRenderingContext2D.prototype.putImageData = function (this: CanvasRenderingContext2D, ...args: unknown[]) {
      draws.count++;
      return (put as (...a: unknown[]) => void).apply(this, args);
    } as typeof put;
  });
  await page.goto("/studio");
  // The site returns to the top once its scripts start, so on a slow machine an early scroll is undone: try until it is drawn
  await expect(async () => {
    await page.locator(GLOBE).scrollIntoViewIfNeeded();
    expect(await draws(page)).toBeGreaterThan(0);
  }).toPass({ timeout: 15_000 });
}
const draws = (page: Page) => page.evaluate(() => (window as unknown as { globeDraws: { count: number } }).globeDraws.count);

test.describe("Studio globe", () => {
  test("tabbing past the cities does not change the choice; Enter does", async ({ page }) => {
    await openStudio(page);
    await cityButton(page, "Surat").focus();
    await page.keyboard.press("Tab");
    await expect(cityButton(page, "Mumbai")).toBeFocused();
    await expect(cityButton(page, "Mumbai")).toHaveAttribute("aria-pressed", "false");
    await expect(cityButton(page, "Surat")).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("Enter");
    await expect(cityButton(page, "Mumbai")).toHaveAttribute("aria-pressed", "true");
  });

  test("with reduced motion the globe rests, and still turns to a picked city", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openStudio(page);
    await page.waitForTimeout(800);
    const rested = await draws(page);
    await page.waitForTimeout(800);
    expect(await draws(page)).toBe(rested);

    const before = await page.locator(GLOBE).evaluate((c: HTMLCanvasElement) => c.toDataURL());
    await cityButton(page, "Hyderabad").click();
    await expect.poll(() => draws(page)).toBeGreaterThan(rested);
    expect(await page.locator(GLOBE).evaluate((c: HTMLCanvasElement) => c.toDataURL())).not.toBe(before);
  });

  test("without reduced motion the globe keeps moving", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await openStudio(page);
    const start = await draws(page);
    await expect.poll(() => draws(page)).toBeGreaterThan(start + 3);
  });
});
