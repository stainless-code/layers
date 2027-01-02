import { defineConfig } from "vitest/config";

export default defineConfig({
  // The source of the packages, so that the tests don't need a build.
  ssr: { resolve: { conditions: ["@stainless-code/source"] } },
  test: {
    include: ["claims/**/*.test.ts", "component-test/react/App.test.tsx"],
    server: { deps: { inline: [/@stainless-code/u] } },
  },
});
