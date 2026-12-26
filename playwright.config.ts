import { existsSync } from "node:fs";
import { chromium, defineConfig } from "@playwright/test";

function resolveChromiumExecutable(): string | undefined {
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH) {
    return process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  }
  const bundled = chromium.executablePath();
  if (bundled && existsSync(bundled)) {
    return undefined;
  }
  const systemChrome = "/usr/bin/google-chrome";
  if (existsSync(systemChrome)) {
    return systemChrome;
  }
  return undefined;
}

const executablePath = resolveChromiumExecutable();
const launchOptions = executablePath ? { executablePath } : undefined;
// Its own port, so the check never runs against a dev server that is already open on 3800
const URL = "http://127.0.0.1:3810";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 2,
  timeout: 60_000,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    baseURL: URL,
    browserName: "chromium",
    launchOptions,
    reducedMotion: "reduce",
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true } },
  ],
  webServer: {
    command: "pnpm exec next start -p 3810",
    url: URL,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
