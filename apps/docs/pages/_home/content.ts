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

/** What Layers holds, and what it leaves to you. */
export const truths = [
  {
    title: "It doesn’t know what a thing looks like",
    text: "It keeps what you gave it, and which line waits. Change the look while it’s open, and your code doesn’t notice.",
    href: "/cases#faces",
    link: "Change it yourself",
  },
  {
    title: "Any code can answer",
    text: "A button in the dialog, a key, another file or a test: each of them can answer, change or close what is open.",
    href: "/guides/open-from-anywhere",
    link: "From anywhere",
  },
  {
    title: "Closing is an answer",
    text: "What you close it with goes to the line that waits. An export can stop because somebody closed its card.",
    href: "/cases#export",
    link: "Stop an export",
  },
  {
    title: "It has no clock",
    text: "A toast that goes by itself brings its own timer. So you decide when it stands still.",
    href: "/examples/toast",
    link: "Build a toast",
  },
  {
    title: "A reload clears everything",
    text: "What is open lives in memory. If a dialog has to come back, keep that in your own state, and open it from there.",
    href: "/guides/open-from-state",
    link: "Open from state",
  },
  {
    title: "See it at work",
    text: "One question with five looks, an export that goes on when you leave the page, and a delete with a way back.",
    href: "/cases",
    link: "Open the three cases",
  },
];

export const choices = [
  {
    title: "What you show",
    text: "A confirm dialog, a form, a drawer, a menu, a toast, progress or several steps.",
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
    text: "The dialog element of the browser, Base UI, React Aria, Radix, UI SDK or your own markup.",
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
    text: "asks before Escape or a button closes the dialog.",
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
    text: "closes all dialogs of a stack, and can stop at one that isn’t saved.",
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
    text: "What you show is a layer. Its options have a name for it, and the component that draws it.",
    code: 'const confirm = layerOptions({ key: ["confirm"], component })',
  },
  {
    title: "Place it",
    text: "An outlet near the root of your app draws the open layers, one on top of the other. In Svelte, it is a short loop.",
    code: "<StackOutlet />",
  },
  {
    title: "Ask",
    text: "From a button, a route, a store or a request. The line waits.",
    code: "const dialog = useLayer(confirm)\nconst ok = await dialog.open({ title })",
  },
];

/** `size` comes from `sizes.json`, which `bun run docs:sizes` measures. */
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
    text: `${size.core} kB for the core and ${size.react} kB for React, minified and compressed. No other packages come along.`,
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
