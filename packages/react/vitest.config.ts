import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

const publishedCore = fileURLToPath(
  new URL("../core/node_modules/layers-0.2.5/dist/index.mjs", import.meta.url),
);

// The React `useStack` reactivity path needs a DOM + client renderer
// (`useSyncExternalStore` rerender + cleanup) that bun:test can't provide.
// Scoped to `tests-dom/**` so `bun test ./src` and vitest never overlap.
export default defineConfig({
  plugins: [
    {
      // Bun links the workspace core as long as its version fits.
      name: "published adapter with its own core",
      enforce: "pre",
      resolveId: (id, importer) =>
        id === "@stainless-code/layers" &&
        importer?.includes("react-layers-0.2.5")
          ? publishedCore
          : undefined,
    },
  ],
  test: {
    environment: "jsdom",
    include: ["tests-dom/**/*.test.{ts,tsx}"],
    globals: false,
    clearMocks: true,
    restoreMocks: true,
    server: { deps: { inline: [/react-layers-0\.2\.5/] } },
  },
});
