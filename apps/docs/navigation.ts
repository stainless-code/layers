/**
 * The one list of pages: the header, the sidebar, and the previous and next links read it.
 * It follows what a reader chooses: what to show, a framework, a UI library, and what has
 * to happen in between.
 */
export const header = [
  { label: "Docs", path: "/", href: "/start/introduction" },
  { label: "Cases", path: "/cases" },
  { label: "Compare", path: "/compare" },
  { label: "Roadmap", path: "/roadmap" },
  { label: "Changelog", path: "/changelog" },
];

export const sidebar = [
  {
    label: "Start",
    items: ["/start/introduction", "/start/quickstart", "/help"],
  },
  {
    label: "What you show",
    items: [
      "/examples",
      "/examples/confirm-dialog",
      "/examples/form-dialog",
      "/examples/drawer",
      "/examples/menu",
      "/examples/toast",
      "/examples/progress",
      "/examples/several-steps",
      "/examples/unsaved-changes",
    ],
  },
  {
    label: "Your framework",
    items: [
      "/frameworks",
      "/frameworks/react",
      "/frameworks/vue",
      "/frameworks/svelte",
      "/frameworks/solid",
      "/frameworks/angular",
      "/frameworks/preact",
      "/frameworks/lit",
      "/frameworks/alpine",
      "/frameworks/your-own",
    ],
  },
  {
    label: "Your UI library",
    items: [
      "/ui",
      "/ui/dialog-element",
      "/ui/base-ui",
      "/ui/react-aria",
      "/ui/radix",
      "/ui/ui-sdk",
    ],
  },
  {
    label: "Guides",
    items: [
      "/guides/open-from-anywhere",
      "/guides/one-at-a-time",
      "/guides/ask-before-closing",
      "/guides/load-data",
      "/guides/save-before-closing",
      "/guides/one-inside-another",
      "/guides/escape",
      "/guides/change-what-is-open",
      "/guides/animate",
      "/guides/check-the-input",
      "/guides/errors",
      "/guides/close-everything",
      "/guides/open-from-state",
      "/guides/draw-it-yourself",
      "/guides/server",
      "/guides/react-native",
      "/guides/test",
      "/guides/inspect",
    ],
  },
  {
    label: "How it works",
    items: [
      "/concepts/how-it-fits",
      "/concepts/life-of-a-layer",
      "/concepts/keys-and-types",
      "/concepts/principles",
    ],
  },
  {
    label: "Reference",
    items: [
      "/reference/options",
      "/reference/call",
      "/reference/client",
      "/reference/imports",
      "/reference/words",
      "/reference/api",
    ],
  },
];
