import { defineConfig } from "blume";
import { orama } from "blume/search";
import { filesystem } from "blume/sources";

import { CURATED_POPULAR } from "./components/curated-popular";
import { FAQS } from "./components/seo/faqs";
import { header, sidebar } from "./navigation";
import { product } from "./product";
import { VIEW_END } from "./scripts/views";

const { base, color, description, name: title, repository, site } = product;
const github = { owner: "stainless-code", repo: product.repo };

export default defineConfig({
  title,
  description,

  logo: { image: "/logo.svg", text: title },

  github: { ...github, branch: "main", dir: "apps/docs" },

  lastModified: "git",

  variables: {
    pkg: product.package,
  },

  content: {
    sources: [filesystem({ root: "content" })],
  },

  changelog: {
    description: `Every ${title} release, newest first: what is new, and what to look at before you update.`,
  },

  navigation: {
    tabs: header,
    sidebar: { display: "flat", items: sidebar },
  },

  // The full list of colors is in theme.css.
  theme: {
    accent: color.text,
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
    markdownComponents: {
      FaqSection: () =>
        FAQS.map(({ question, answer }) => `## ${question}\n\n${answer}`).join(
          "\n\n",
        ),
      Frameworks: () => "",
      Live: ({ props }) => `On the page, this runs: ${props.text}`,
      ReactOnly: ({ props }) =>
        `This program is in React. ${props.same} in every framework. How a dialog looks in yours: ${product.frameworks
          .map((name) => `[${name}](/frameworks/${name.toLowerCase()})`)
          .join(", ")}.`,
      View: ({ children, props }) =>
        `### ${props.title}\n\n${children}\n\n${VIEW_END}`,
    },
  },

  seo: {
    og: {
      enabled: true,
      fonts: [
        { name: "Inter Tight", weight: [400, 600] },
        { name: "JetBrains Mono", weight: 400 },
      ],
      palette: {
        accent: color.text.dark,
        background: "#0b0b0a",
        border: "#333331",
        foreground: "#ededea",
        muted: "#a3a39e",
      },
      titles: { "/404": "Page not found" },
    },
    rss: { enabled: true, types: ["changelog"] },
    sitemap: true,
    // Crawlers only read the file at the root of the domain. The main site has it.
    robots: false,
    structuredData: true,
    software: {
      license: "https://opensource.org/license/mit",
      price: 0,
      sameAs: [repository, product.npm],
    },
  },

  deployment: {
    site,
    base,
  },
});
