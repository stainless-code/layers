import { defineConfig, devices } from "@playwright/test";

const PORT = 4321;

/** Tries the built site: run `bun run docs:build` first. */
export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  timeout: 20_000,
  expect: { timeout: 3000 },
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? "github" : "list",
  use: {
    ...devices["Desktop Chrome"],
    actionTimeout: 3000,
    baseURL: `http://localhost:${PORT}`,
    launchOptions: { executablePath: process.env.BROWSER_PATH },
    trace: "retain-on-failure",
  },
  webServer: {
    command: `blume preview --port ${PORT}`,
    port: PORT,
    reuseExistingServer: !process.env.CI,
  },
});
