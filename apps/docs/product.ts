import type { ToolMark } from "./components/brand/drawings";

/**
 * What a product sets. The shell, the checks and the scripts read it from here, so that
 * their files are the same in every tool of Stainless Code.
 */
export interface Product {
  name: string;
  /** Its logo in `components/brand/drawings.ts`, and its folder in `public/brand`. */
  mark: ToolMark;
  /** The search result of the home page, and the first line for agents. */
  description: string;
  package: string;
  /** The command that a visitor copies first. */
  install: string;
  repo: string;
  repository: string;
  npm: string;
  site: string;
  /** Where the site is on the domain. */
  base: string;
  /** The same as in `product.css`, for places without CSS. */
  color: { text: { light: string; dark: string } };
  /**
   * Names of the views of a page, in the order of the row that chooses one: frameworks,
   * systems or languages. Agents get a file for each. Empty for a product without them.
   */
  frameworks: readonly string[];
  /** What such a name is: a framework, an agent, a system. And the label of their row. */
  view: { one: string; many: string; label: string };
  /** The first page for somebody who wants to begin. */
  start: string;
  /** Words that name a part written by a script, as in the comment `example: a/b`. */
  marks: readonly string[];
  /** Pages that a script writes, by the start of their address. Their words aren't checked. */
  generated: readonly string[];
  /** Files and folders of the repository that link to this site. */
  linkedFrom: readonly string[];
  /** Words of ideas for the object on the home page. While none is chosen, no text has one. */
  notChosen: RegExp;
}

export const product = {
  name: "Layers",
  mark: "layers",
  description:
    "Open a dialog, drawer or toast from any line of your code and await the answer. For React, Vue, Svelte, Solid, Angular and more. Headless, free, MIT.",
  package: "@stainless-code/layers",
  install: "npm i @stainless-code/react-layers",
  repo: "layers",
  repository: "https://github.com/stainless-code/layers",
  npm: "https://www.npmjs.com/package/@stainless-code/layers",
  site: "https://stainless-code.com",
  base: "/layers",
  color: {
    text: { light: "#0a6f5e", dark: "#54dcc3" },
  },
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
  view: { one: "framework", many: "frameworks", label: "Your framework" },
  start: "/start/quickstart",
  marks: ["example"],
  generated: ["/reference/api/"],
  linkedFrom: ["README.md", "packages"],
  notChosen:
    /\b(?:switchboards?|operators?|jacks?|plugboards?|glass|multiplane|vacuum tubes?)\b/giu,
} as const satisfies Product;
