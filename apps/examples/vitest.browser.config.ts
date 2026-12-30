import { join } from "node:path";

import { playwright } from "@vitest/browser-playwright";
import { mergeConfig } from "vitest/config";

import config from "./component-test/react/vitest.config";

/** The config of the page, with another Chromium when `BROWSER_PATH` names one. */
export default mergeConfig(config, {
  root: join(import.meta.dirname, "component-test/react"),
  cacheDir: join(import.meta.dirname, "node_modules/.vite/component-test"),
  test: {
    browser: {
      provider: playwright({
        launchOptions: { executablePath: process.env.BROWSER_PATH },
      }),
    },
  },
});
