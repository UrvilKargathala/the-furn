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

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  timeout: 60_000,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    baseURL: "http://127.0.0.1:3800",
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  },
  projects: [
    {
      name: "chromium",
      use: {
        browserName: "chromium",
        launchOptions: executablePath ? { executablePath } : undefined,
      },
    },
  ],
  webServer: {
    command: "pnpm start",
    url: "http://127.0.0.1:3800",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
