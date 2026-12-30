import { expect, test } from "@playwright/test";

test.describe("Contact form", () => {
  test.beforeEach(async ({ page }) => {
    await page.route((url) => url.hostname !== "127.0.0.1", (route) => route.abort());
    await page.route("**/api/contact", (route) => route.abort());
  });

  test("changing state twice shows the cities of the last one, even if the first answer is slower", async ({ page }) => {
    let release!: () => void;
    const held = new Promise<void>((r) => { release = r; });
    await page.route("**/api/geo?state=MH", async (route) => { await held; await route.continue(); });
    await page.goto("/contact");
    await expect(page.locator("#city")).toContainText("Surat");

    const pickState = async (name: string) => {
      await page.locator("#state").click();
      await page.getByRole("combobox", { name: /Search State/ }).fill(name);
      await page.keyboard.press("Enter");
      await expect(page.locator("#state")).toContainText(name);
    };
    await pickState("Maharashtra");
    await pickState("Goa");
    await expect(page.locator("#city")).toBeEnabled();
    const late = page.waitForResponse("**/api/geo?state=MH");
    release();
    await (await late).finished();
    await page.waitForTimeout(300);

    await page.locator("#city").click();
    await page.getByRole("combobox", { name: /Search City/ }).fill("pan");
    await expect(page.getByRole("option", { name: "Panaji", exact: true })).toBeVisible();
    await expect(page.getByRole("option", { name: "Panvel", exact: true })).toHaveCount(0);
  });

  test("when the state list can't load, the city can be typed and is sent", async ({ page }) => {
    await page.route("**/api/geo*", (route) => route.abort());
    let sent: Record<string, string> = {};
    await page.route("**/api/contact", async (route) => { sent = route.request().postDataJSON(); await route.fulfill({ json: { ok: true } }); });
    await page.goto("/contact");
    await page.getByLabel("City (optional)").fill("Navsari");
    await expect(page.locator("#state")).toHaveCount(0);
    await page.locator("#name").fill("Test");
    await page.locator("#phone").fill("9876543210");
    await page.locator("#enquiry form button[type=submit]").click();
    await expect(page.getByRole("heading", { name: "Thank you, Test." })).toBeVisible();
    expect(sent.city).toBe("Navsari");
  });

  test("the facts above the form fill the whole strip", async ({ page }) => {
    await page.goto("/contact");
    const gap = await page.locator("#enquiry ul").first().evaluate((ul) => ul.getBoundingClientRect().right - ul.lastElementChild!.getBoundingClientRect().right);
    expect(Math.abs(gap)).toBeLessThan(2);
  });
});
