import { defineConfig } from "blume";
import { orama } from "blume/search";
import { filesystem } from "blume/sources";

import { CURATED_POPULAR } from "./components/curated-popular";
import { header, sidebar } from "./navigation";

const title = "Layers";
const description =
  "Open a dialog, drawer or toast from any line of your code and await the answer. For React, Vue, Svelte, Solid, Angular and more. Free, MIT.";
const site = "https://stainless-code.com";
const owner = "stainless-code";
const repo = "layers";
const repository = `https://github.com/${owner}/${repo}`;

export default defineConfig({
  title,
  description,

  logo: { image: "/logo.svg", text: title },

  github: { owner, repo, branch: "main", dir: "apps/docs" },

  lastModified: "git",

  variables: {
    pkg: "@stainless-code/layers",
  },

  content: {
    sources: [filesystem({ root: "content" })],
  },

  changelog: {
    description:
      "Every Layers release, newest first: what is new, and what to look at before you update.",
  },

  navigation: {
    tabs: header,
    sidebar: { display: "flat", items: sidebar },
  },

  // The full list of colors is in theme.css.
  theme: {
    accent: { light: "#0a6f5e", dark: "#54dcc3" },
    background: { light: "#ededea", dark: "#111110" },
    radius: "md",
    mode: "system",
    fonts: {
      display: { name: "Inter Tight", weights: ["400..900"] },
      body: { name: "Inter Tight", weights: ["400..900"] },
      mono: "jetbrains-mono",
    },
  },
  search: {
    provider: orama(),
    // Cmd+K empty-state + shared with 404 via CURATED_POPULAR.
    popular: CURATED_POPULAR.map(({ route, label }) => ({
      href: route,
      label,
    })),
  },

  markdown: {
    externalLinks: true,
    code: {
      icons: true,
      theme: {
        light: "github-light-high-contrast",
        dark: "github-dark-default",
      },
    },
  },

  toc: { minHeadingLevel: 2, maxHeadingLevel: 3 },

  export: { epub: true, pdf: true },

  agents: {
    llmsTxt: true,
    agentReadability: true,
  },

  seo: {
    og: {
      enabled: true,
      fonts: [
        { name: "Inter Tight", weight: [400, 600] },
        { name: "JetBrains Mono", weight: 400 },
      ],
      palette: {
        accent: "#54dcc3",
        background: "#0b0b0a",
        border: "#333331",
        foreground: "#ededea",
        muted: "#a3a39e",
      },
      titles: { "/404": "Page not found" },
    },
    rss: { enabled: true, types: ["changelog"] },
    sitemap: true,
    robots: true,
    structuredData: true,
    software: {
      license: "https://opensource.org/license/mit",
      price: 0,
      sameAs: [
        repository,
        "https://www.npmjs.com/package/@stainless-code/layers",
      ],
    },
  },

  deployment: {
    site,
    base: "/layers",
  },
});
