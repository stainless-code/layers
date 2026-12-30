/** Texts of the home page, below the first screen. */
export const ways = {
  byHand: {
    title: "By hand",
    text: "One flag, one dialog and two callbacks in every component that asks. A function outside of a component can’t ask at all.",
  },
  withLayers: {
    title: "With Layers",
    text: "The question, the answer and what comes next stand in one function. The dialog is written once and drawn in one place.",
  },
};

export const choices = [
  {
    title: "What you show",
    text: "A confirm dialog, a form, a drawer, a toast, progress or several steps.",
    href: "/examples",
    link: "Pick an example",
  },
  {
    title: "Your framework",
    text: "React, Vue, Svelte, Solid, Angular, Preact, Lit, Alpine or none.",
    href: "/frameworks",
    link: "Find yours",
  },
  {
    title: "Your UI library",
    text: "The dialog element of the browser, Base UI, React Aria, Radix or your own markup.",
    href: "/ui",
    link: "See how they meet",
  },
];

export const asks = [
  {
    question: "What if three things ask at once?",
    code: 'strategy: "serial"',
    text: "shows one and keeps the others in line. Without it, they stack.",
    href: "/guides/one-at-a-time",
  },
  {
    question: "What if there is unsaved work?",
    code: "addBlocker",
    text: "asks before a dialog closes, however it was closed.",
    href: "/guides/ask-before-closing",
  },
  {
    question: "Can it load its data first?",
    code: "loadFn",
    text: "loads while the dialog is open, and stops when it closes.",
    href: "/guides/load-data",
  },
  {
    question: "Can a dialog open another one?",
    code: "useLayerGroup",
    text: "ties them together. When the outer one goes, so does the inner one.",
    href: "/guides/one-inside-another",
  },
  {
    question: "Can I change what is already open?",
    code: "update",
    text: "moves a progress toast from 10 to 100 percent without a second one.",
    href: "/guides/change-what-is-open",
  },
  {
    question: "Does it slide out before it goes?",
    code: "exitingDelay",
    text: "keeps it for your animation. Your code has its answer already.",
    href: "/guides/animate",
  },
  {
    question: "What happens at logout?",
    code: "dismissAll",
    text: "closes everything, and can stop at a dialog that isn’t saved.",
    href: "/guides/close-everything",
  },
  {
    question: "How do I test code that asks?",
    code: "dismiss(true)",
    text: "answers from the test, with or without a browser.",
    href: "/guides/test",
  },
];

export const steps = [
  {
    title: "Describe it",
    text: "What it gets, what it answers, and the component that draws it.",
    code: 'layerOptions<Question, boolean>({ key: ["confirm"], component })',
  },
  {
    title: "Place it",
    text: "One outlet near the root of your app. It draws whatever is open.",
    code: "<StackOutlet />",
  },
  {
    title: "Ask",
    text: "From a button, a route, a store or a request. The line waits.",
    code: "const ok = await dialog.open({ title })",
  },
];

/** `size` is measured while the page is built. */
export const facts = (size: { core: number; react: number }) => [
  {
    title: "Typed from end to end",
    text: "The code that asks knows what comes back. A missing title or a wrong answer is an error in your editor.",
    href: "/concepts/keys-and-types",
    link: "Keys and types",
  },
  {
    title: "Yours stays yours",
    text: "Layers draws nothing. The look, the focus and what a screen reader says come from your components.",
    href: "/ui",
    link: "Who does what",
  },
  {
    title: "Small",
    text: `${size.core} kB for the core and ${size.react} kB for React, compressed. No other packages come along.`,
    href: "/reference/imports",
    link: "All imports",
  },
  {
    title: "Free",
    text: "MIT licence, also at work. The source is on GitHub.",
    href: "https://github.com/stainless-code/layers",
    link: "Read the source",
  },
];
