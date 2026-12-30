import { defineConfig, devices } from "@playwright/test";

import { FRAMEWORKS, portOf } from "./frameworks";

/** Another Chromium than the one of Playwright, such as Brave or Chrome. */
const executablePath = process.env.BROWSER_PATH;

export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  timeout: 12_000,
  expect: { timeout: 3000 },
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? "github" : "list",
  use: {
    ...devices["Desktop Chrome"],
    launchOptions: { executablePath },
    actionTimeout: 3000,
    trace: "retain-on-failure",
  },
  projects: [...FRAMEWORKS, "alpine"].map((name) => ({ name })),
  // `ONLY=vue` starts one server instead of eight. Use it with `--project vue`.
  webServer: FRAMEWORKS.filter(
    (framework) => (process.env.ONLY ?? framework) === framework,
  ).map((framework) => ({
    command: "vite",
    env: { FRAMEWORK: framework },
    port: portOf(framework),
    reuseExistingServer: !process.env.CI,
  })),
});
