import { defineConfig } from "vitest/config";

// Soft-dismiss after attach needs a DOM + client renderer
// (`StackProvider` / outlet) that bun:test can't provide.
// Scoped to `tests-dom/**` so `bun test ./src` and vitest never overlap.
export default defineConfig({
  // The panel is made with Solid, whose build for Node renders nothing.
  resolve: { conditions: ["browser", "development"] },
  test: {
    environment: "jsdom",
    include: ["tests-dom/**/*.test.{ts,tsx}"],
    globals: false,
    clearMocks: true,
    restoreMocks: true,
    server: {
      deps: {
        inline: [
          /solid-js/,
          /@tanstack\//,
          /layers-devtools/,
          /packages\/devtools/,
        ],
      },
    },
  },
});
