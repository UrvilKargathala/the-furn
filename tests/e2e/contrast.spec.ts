import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const CORE_ROUTES = [
  "/",
  "/services",
  "/services/modular-kitchens",
  "/process",
  "/studio",
  "/blog",
  "/contact",
] as const;

/**
 * Scroll through the page so `whileInView` reveals and sticky sections settle,
 * then return to the top and wait briefly for transitions to complete.
 */
async function settlePage(page: Page) {
  await page.waitForLoadState("networkidle");
  // Wait for the home intro loader overlay (1.25s total) if present
  await page.waitForFunction(
    () => !document.querySelector(".fixed.inset-0.z-\\[100\\]"),
    undefined,
    { timeout: 5_000 },
  ).catch(() => {});

  await page.evaluate(async () => {
    const step = Math.max(400, Math.floor(window.innerHeight * 0.8));
    for (let y = 0; y <= document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(400);
}

/**
 * Evaluate WCAG contrast ratio of an element's border against its effective
 * opaque background color in the browser using exact sRGB alpha compositing.
 */
async function measureBorderContrast(
  page: Page,
  selector: string,
  side: "borderColor" | "borderBottomColor" = "borderColor",
): Promise<{ count: number; minRatio: number; failures: string[] }> {
  return page.evaluate(
    ({ sel, borderProp }) => {
      type RGBA = [number, number, number, number];

      function parseCssColor(color: string): RGBA | null {
        const m = color.match(
          /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)/i,
        );
        if (m) {
          return [
            Number(m[1]),
            Number(m[2]),
            Number(m[3]),
            m[4] !== undefined ? Number(m[4]) : 1,
          ];
        }
        // Fallback via canvas for modern color spaces (e.g. oklch / color(srgb ...))
        const canvas = document.createElement("canvas");
        canvas.width = 1;
        canvas.height = 1;
        const ctx = canvas.getContext("2d");
        if (!ctx) return null;
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
        return [r, g, b, a / 255];
      }

      function composite(fg: RGBA, bg: [number, number, number]): [number, number, number] {
        const a = fg[3];
        return [
          fg[0] * a + bg[0] * (1 - a),
          fg[1] * a + bg[1] * (1 - a),
          fg[2] * a + bg[2] * (1 - a),
        ];
      }

      function relativeLuminance([r, g, b]: [number, number, number]): number {
        const toLinear = (c: number) => {
          const s = c / 255;
          return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        };
        return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
      }

      function contrastRatio(c1: [number, number, number], c2: [number, number, number]): number {
        const l1 = relativeLuminance(c1);
        const l2 = relativeLuminance(c2);
        const lighter = Math.max(l1, l2);
        const darker = Math.min(l1, l2);
        return (lighter + 0.05) / (darker + 0.05);
      }

      function getEffectiveBackground(el: Element): [number, number, number] {
        const layers: RGBA[] = [];
        let cur: Element | null = el;
        while (cur) {
          const bg = parseCssColor(getComputedStyle(cur).backgroundColor);
          if (bg && bg[3] > 0) {
            layers.push(bg);
            if (bg[3] >= 0.999) break;
          }
          cur = cur.parentElement;
        }
        let rgb: [number, number, number] = [243, 241, 237]; // ivory default
        for (let i = layers.length - 1; i >= 0; i--) {
          rgb = composite(layers[i], rgb);
        }
        return rgb;
      }

      const nodes = Array.from(document.querySelectorAll(sel));
      const failures: string[] = [];
      let minRatio = Infinity;
      let count = 0;

      for (const el of nodes) {
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;
        const style = getComputedStyle(el);
        if (style.visibility === "hidden" || style.display === "none") continue;
        const borderWidth =
          borderProp === "borderBottomColor"
            ? parseFloat(style.borderBottomWidth)
            : parseFloat(style.borderTopWidth);
        if (!borderWidth || borderWidth <= 0) continue;

        const rawBorder =
          borderProp === "borderBottomColor" ? style.borderBottomColor : style.borderTopColor;
        const parsedBorder = parseCssColor(rawBorder);
        if (!parsedBorder || parsedBorder[3] === 0) continue;

        const bg = getEffectiveBackground(el.parentElement ?? el);
        const blendedBorder = composite(parsedBorder, bg);
        const ratio = contrastRatio(blendedBorder, bg);
        count++;
        if (ratio < minRatio) minRatio = ratio;
        if (ratio < 3.0) {
          failures.push(
            `${el.tagName.toLowerCase()} "${(el.textContent ?? "").trim().slice(0, 40)}" border=${rawBorder} ratio=${ratio.toFixed(2)}:1`,
          );
        }
      }

      return { count, minRatio, failures };
    },
    { sel: selector, borderProp: side },
  );
}

test.describe("Surface-scoped contrast and WCAG 2.2 AA compliance", () => {
  test("surface custom properties resolve to verified WCAG 2.2 AA contrast ratios", async ({ page }) => {
    await page.goto("/");
    const results = await page.evaluate(() => {
      const surfaces: Record<string, [number, number, number]> = {
        ivory: [243, 241, 237],
        sand: [231, 225, 216],
        ink: [27, 25, 21],
        brass: [199, 132, 63],
      };

      function parseRgb(color: string): [number, number, number, number] {
        const m = color.match(
          /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)/i,
        );
        if (!m) throw new Error(`Unable to parse color: ${color}`);
        return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] !== undefined ? Number(m[4]) : 1];
      }

      function ratio(fgStr: string, bg: [number, number, number]): number {
        const [r, g, b, a] = parseRgb(fgStr);
        const blended: [number, number, number] = [
          r * a + bg[0] * (1 - a),
          g * a + bg[1] * (1 - a),
          b * a + bg[2] * (1 - a),
        ];
        const lum = (rgb: [number, number, number]) => {
          const lin = (c: number) => {
            const s = c / 255;
            return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
          };
          return 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2]);
        };
        const l1 = lum(blended);
        const l2 = lum(bg);
        return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      }

      const out: Record<string, Record<string, number>> = {};
      for (const [name, bg] of Object.entries(surfaces)) {
        const probe = document.createElement("div");
        probe.setAttribute("data-surface", name);
        document.body.appendChild(probe);
        const tokens = ["--fg-primary", "--fg-muted", "--fg-accent", "--border-control"] as const;
        out[name] = {};
        for (const token of tokens) {
          probe.style.color = `var(${token})`;
          const resolved = getComputedStyle(probe).color;
          out[name][token] = Number(ratio(resolved, bg).toFixed(2));
        }
        probe.remove();
      }
      return out;
    });

    for (const [surface, tokens] of Object.entries(results)) {
      expect(tokens["--fg-primary"], `${surface} --fg-primary`).toBeGreaterThanOrEqual(4.5);
      expect(tokens["--fg-muted"], `${surface} --fg-muted`).toBeGreaterThanOrEqual(4.5);
      expect(tokens["--fg-accent"], `${surface} --fg-accent`).toBeGreaterThanOrEqual(4.5);
      expect(tokens["--border-control"], `${surface} --border-control`).toBeGreaterThanOrEqual(3.0);
    }
  });

  for (const route of CORE_ROUTES) {
    test(`axe-core color-contrast passes with 0 violations on ${route}`, async ({ page }) => {
      await page.goto(route);
      await settlePage(page);

      const results = await new AxeBuilder({ page })
        .withRules(["color-contrast"])
        .analyze();

      const summary = results.violations.flatMap((v) =>
        v.nodes.map((n) => `${n.target.join(" ")}: ${n.failureSummary ?? v.help}`),
      );

      expect(results.violations, `Color contrast violations on ${route}:\n${summary.join("\n")}`).toEqual([]);
    });
  }

  test("interactive control borders meet >= 3:1 contrast (WCAG 2.2 SC 1.4.11)", async ({ page }) => {
    // 1. Contact page: text inputs, textarea, comboboxes, unselected radio pills
    await page.goto("/contact");
    await settlePage(page);

    const fields = await measureBorderContrast(
      page,
      'form input[type="text"], form input[type="tel"], form input[type="email"], form textarea, form button[role="combobox"]',
      "borderBottomColor",
    );
    expect(fields.count, "Expected contact form fields").toBeGreaterThan(0);
    expect(fields.failures, `Contact form field border failures: ${fields.failures.join("; ")}`).toEqual([]);

    const radios = await measureBorderContrast(page, 'form button[role="radio"][aria-checked="false"]');
    expect(radios.count, "Expected unselected radio pill").toBeGreaterThan(0);
    expect(radios.failures, `Radio pill border failures: ${radios.failures.join("; ")}`).toEqual([]);

    // 2. Home page: outline-light buttons and closed FAQ toggle circles
    await page.goto("/");
    await settlePage(page);

    const homeButtons = await measureBorderContrast(page, "a.btn-fill.border, button.btn-fill.border");
    expect(homeButtons.count, "Expected bordered buttons on /").toBeGreaterThan(0);
    expect(homeButtons.failures, `Home button border failures: ${homeButtons.failures.join("; ")}`).toEqual([]);

    const faqToggles = await measureBorderContrast(page, "details:not([open]) summary span[aria-hidden]");
    expect(faqToggles.count, "Expected closed FAQ toggles on /").toBeGreaterThan(0);
    expect(faqToggles.failures, `FAQ toggle border failures: ${faqToggles.failures.join("; ")}`).toEqual([]);

    // Carousel controls if testimonials are rendered
    const carouselBtns = await measureBorderContrast(
      page,
      'button[aria-label="Previous story"], button[aria-label="Next story"]',
    );
    if (carouselBtns.count > 0) {
      expect(carouselBtns.failures, `Carousel control border failures: ${carouselBtns.failures.join("; ")}`).toEqual([]);
    }

    // 3. Studio page: outline buttons and unselected city filter pills
    await page.goto("/studio");
    await settlePage(page);

    const studioButtons = await measureBorderContrast(page, "a.btn-fill.border, button.btn-fill.border");
    expect(studioButtons.count, "Expected bordered buttons on /studio").toBeGreaterThan(0);
    expect(studioButtons.failures, `Studio button border failures: ${studioButtons.failures.join("; ")}`).toEqual([]);

    const cityPills = await measureBorderContrast(page, 'button[aria-pressed="false"]');
    expect(cityPills.count, "Expected unselected city pills on /studio").toBeGreaterThan(0);
    expect(cityPills.failures, `City pill border failures: ${cityPills.failures.join("; ")}`).toEqual([]);
  });

  test("inactive Step and OptionCard elements have no opacity-30/opacity-40 dimming", async ({ page }) => {
    await page.goto("/");
    await settlePage(page);

    const dimmedSteps = await page.locator("#process [class*='opacity-30'], #process [class*='opacity-40']").count();
    expect(dimmedSteps).toBe(0);

    await page.goto("/services/modular-kitchens");
    await settlePage(page);

    const dimmedOptions = await page.locator("[data-surface='sand'] [class*='opacity-30'], [data-surface='sand'] [class*='opacity-40']").count();
    expect(dimmedOptions).toBe(0);
  });

  test("all <dl> links on /contact and /studio render visible default underlines (WCAG 2.2 SC 1.4.1)", async ({ page }) => {
    for (const [route, selector] of [
      ["/contact", "dl a"],
      ["/studio", "#visit dl a"],
    ] as const) {
      await page.goto(route);
      await settlePage(page);

      const links = await page.evaluate((sel) => {
        return Array.from(document.querySelectorAll(sel)).map((el) => {
          const style = getComputedStyle(el);
          return {
            text: (el.textContent ?? "").trim(),
            textDecorationLine: style.textDecorationLine,
            hasLinkInline: el.classList.contains("link-inline"),
          };
        });
      }, selector);

      expect(links.length, `Expected <dl> links on ${route}`).toBeGreaterThan(0);
      for (const link of links) {
        expect(link.hasLinkInline, `${route} link "${link.text}" should have .link-inline`).toBe(true);
        expect(
          link.textDecorationLine,
          `${route} link "${link.text}" should render underline by default`,
        ).toContain("underline");
      }
    }
  });
});
