import type { ToolMark } from "./components/brand/drawings";

/**
 * Everything that the shell, the checks and the scripts know about this product. Another
 * tool of Stainless Code changes this file and `product.css`, and keeps the rest.
 */
export const product = {
  name: "Layers",
  /** Its logo in `components/brand/drawings.ts`, and its folder in `public/brand`. */
  mark: "layers" satisfies ToolMark as ToolMark,
  /** The search result of the home page, and the first line for agents. */
  description:
    "Open a dialog, drawer or toast from any line of your code and await the answer. For React, Vue, Svelte, Solid, Angular and more. Free, MIT.",
  package: "@stainless-code/layers",
  /** The command that a visitor copies first. */
  install: "npm i @stainless-code/react-layers",
  repo: "layers",
  repository: "https://github.com/stainless-code/layers",
  npm: "https://www.npmjs.com/package/@stainless-code/layers",
  site: "https://stainless-code.com",
  /** Where the site is on the domain. */
  base: "/layers",
  /** The same as in `product.css`, for places without CSS. */
  color: {
    text: { light: "#0a6f5e", dark: "#54dcc3" },
  },
  /** Names of the views of a page, in the order of the row that chooses one. */
  frameworks: [
    "React",
    "Vue",
    "Svelte",
    "Solid",
    "Angular",
    "Preact",
    "Lit",
    "Alpine",
  ],
  /** Words of ideas for the object on the home page. While none is chosen, no text has one. */
  notChosen:
    /\b(?:switchboards?|operators?|jacks?|plugboards?|glass|multiplane|vacuum tubes?)\b/giu,
} as const;
