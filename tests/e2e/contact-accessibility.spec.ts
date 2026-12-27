import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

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

test.describe("Contact page DOM order, focus order, and map link label (WCAG 2.2 A)", () => {
  test.beforeEach(async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Contact accessibility suite sets explicit viewports once under desktop project");
    await page.route((url) => url.hostname !== "127.0.0.1", (route) => route.abort());
    await page.route("**/api/contact", (route) => route.abort());
  });

  for (const { width, height, layout } of [
    { width: 390, height: 844, layout: "stacked" as const },
    { width: 1280, height: 800, layout: "side-by-side" as const },
  ]) {
    test(`matches DOM order to visual order and passes label-content-name-mismatch at ${width}x${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto("/contact");
      await waitForPageReady(page);

      const layoutCheck = await page.evaluate(() => {
        const enquiry = document.getElementById("enquiry");
        const grid = enquiry?.firstElementChild;
        const form = enquiry?.querySelector("form");
        const details = enquiry?.querySelector("dl");
        if (!enquiry || !grid || !form || !details || grid.children.length < 2) {
          return null;
        }
        const firstCol = grid.children[0] as HTMLElement;
        const secondCol = grid.children[1] as HTMLElement;
        const firstRect = firstCol.getBoundingClientRect();
        const secondRect = secondCol.getBoundingClientRect();
        return {
          formInFirstCol: firstCol.contains(form),
          detailsInSecondCol: secondCol.contains(details),
          domFollows: Boolean(form.compareDocumentPosition(details) & Node.DOCUMENT_POSITION_FOLLOWING),
          firstRect: { top: firstRect.top, bottom: firstRect.bottom, left: firstRect.left, right: firstRect.right },
          secondRect: { top: secondRect.top, bottom: secondRect.bottom, left: secondRect.left, right: secondRect.right },
        };
      });

      expect(layoutCheck, "Expected #enquiry grid with form and contact details columns").not.toBeNull();
      expect(layoutCheck!.formInFirstCol).toBe(true);
      expect(layoutCheck!.detailsInSecondCol).toBe(true);
      expect(layoutCheck!.domFollows).toBe(true);

      if (layout === "stacked") {
        expect(layoutCheck!.firstRect.top).toBeLessThan(layoutCheck!.secondRect.top);
        expect(layoutCheck!.firstRect.bottom).toBeLessThanOrEqual(layoutCheck!.secondRect.top + 1);
      } else {
        expect(layoutCheck!.firstRect.left).toBeLessThan(layoutCheck!.secondRect.left);
        expect(layoutCheck!.firstRect.right).toBeLessThanOrEqual(layoutCheck!.secondRect.left + 1);
      }

      // Focusing #enquiry and pressing Tab must enter the form toggle before contact details links
      await page.locator("#enquiry").focus();
      await page.keyboard.press("Tab");
      const firstRadio = page.locator('#enquiry form [role="radiogroup"] button[role="radio"][aria-checked="true"]');
      await expect(firstRadio).toBeFocused();

      // Google Maps overlay link accessible name starts verbatim with visible label
      const mapLink = page.locator('#enquiry .group a[target="_blank"]').filter({ hasText: "Open in Google Maps" });
      await expect(mapLink).toHaveCount(1);
      await expect(mapLink).not.toHaveAttribute("aria-label", /.+/);
      await expect(mapLink).toHaveAccessibleName("Open in Google Maps (THE FURN studio, Pal Gam, Surat)");
      await expect(mapLink.locator('span[aria-hidden="true"]')).toHaveText("↗");

      // Keyboard focus on the map link activates visible group-focus-within badge styling
      const mapBadge = mapLink.locator("> span");
      const unfocusedBg = await mapBadge.evaluate((el) => getComputedStyle(el).backgroundColor);
      await mapLink.focus();
      await expect(mapLink).toBeFocused();
      await page.waitForTimeout(250);
      const focusedBg = await mapBadge.evaluate((el) => getComputedStyle(el).backgroundColor);
      expect(focusedBg).not.toBe(unfocusedBg);

      // Axe-core label-content-name-mismatch check
      const results = await new AxeBuilder({ page })
        .withRules(["label-content-name-mismatch"])
        .analyze();
      const summary = results.violations.flatMap((v) =>
        v.nodes.map((n) => `[${v.id}] ${n.target.join(" ")}: ${n.failureSummary ?? v.help}`),
      );
      expect(results.violations, `label-content-name-mismatch violations:\n${summary.join("\n")}`).toEqual([]);
    });
  }

  test("mobile JumpTo focuses #enquiry so the next Tab press enters the enquiry form toggle", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/contact");
    await waitForPageReady(page);

    const jumpButton = page.getByRole("button", { name: /Fill the form/i });
    await expect(jumpButton).toBeVisible();
    await jumpButton.click();

    await expect(page.locator("#enquiry")).toBeFocused();

    await page.keyboard.press("Tab");
    const activeRadio = page.locator('#enquiry form [role="radiogroup"] button[role="radio"][aria-checked="true"]');
    await expect(activeRadio).toBeFocused();

    const radioBox = await activeRadio.boundingBox();
    expect(radioBox).not.toBeNull();
    expect(radioBox!.y).toBeLessThan(844);
  });
});
