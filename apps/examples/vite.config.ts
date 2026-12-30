import { existsSync } from "node:fs";
import { join } from "node:path";

import { defineConfig } from "vite";
import type { OxcOptions, Plugin, PluginOption } from "vite";

import { FRAMEWORKS, portOf } from "./frameworks";
import type { Framework } from "./frameworks";

/** `FRAMEWORK=vue bun run dev`, then open `/confirm-dialog/vue/`. */
const framework = (process.env.FRAMEWORK ?? "react") as Framework;
if (!FRAMEWORKS.includes(framework)) {
  throw new Error(`FRAMEWORK is one of ${FRAMEWORKS.join(", ")}`);
}

const plugins: Record<Framework, () => Promise<PluginOption>> = {
  react: async () => [],
  preact: async () => [],
  lit: async () => [],
  plain: async () => [],
  vue: async () => (await import("@vitejs/plugin-vue")).default(),
  solid: async () => (await import("vite-plugin-solid")).default(),
  svelte: async () =>
    (await import("@sveltejs/vite-plugin-svelte")).svelte({
      configFile: false,
    }),
  "svelte-store": async () => plugins.svelte(),
  angular: async () =>
    (await import("@analogjs/vite-plugin-angular")).default({
      liveReload: false,
      tsconfig: join(import.meta.dirname, "tsconfig.angular.json"),
    }),
};

const compilers: Partial<Record<Framework, OxcOptions>> = {
  preact: { jsx: { importSource: "preact", runtime: "automatic" } },
  // The same as `experimentalDecorators` without `useDefineForClassFields`.
  lit: {
    decorator: { legacy: true },
    assumptions: { setPublicClassFields: true },
    typescript: { removeClassFieldsWithoutInitializer: true },
  },
};

/** A page for each folder with a `main` file, so that no example needs an HTML file. */
const pages: Plugin = {
  name: "example-pages",
  configureServer: (server) => () => {
    server.middlewares.use((request, response, next) => {
      const [path = ""] = (request.originalUrl ?? "").split("?");
      const main = ["main.tsx", "main.ts"]
        .map((file) => join(path, file))
        .find((file) => existsSync(join(import.meta.dirname, file)));
      if (!main) return next();
      void server
        .transformIndexHtml(
          path,
          `<!doctype html><html lang="en"><head><title>Example</title><link rel="icon" href="data:," /></head><body><div id="app"></div><script type="module" src="${main}"></script></body></html>`,
        )
        .then((html) => {
          response.setHeader("Content-Type", "text/html");
          response.end(html);
        }, next);
    });
  },
};

export default defineConfig(async () => ({
  appType: "custom" as const,
  cacheDir: `node_modules/.vite/${framework}`,
  server: { port: portOf(framework), strictPort: true },
  oxc: compilers[framework],
  // Found before the first page, so that no page reloads in the middle of a test.
  optimizeDeps: { entries: [`*/${framework}/main.{ts,tsx}`] },
  plugins: [pages, await plugins[framework]()],
}));
