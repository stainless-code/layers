/** What is on /roadmap, from the bottom of the pile to the top. */
export type State = "today" | "made" | "idea";

export interface Part {
  id: string;
  /** On the drawing: a word or two. */
  name: string;
  state: State;
  question: string;
  text: string;
  /** A page of the docs, for what works today. */
  page?: string;
  /** The issue or pull request, when there is one. */
  work?: number;
}

export const STATES: Record<State, { group: string; link: string }> = {
  today: { group: "Works today", link: "Read how" },
  made: { group: "Being made", link: "Follow the work" },
  idea: { group: "Ideas", link: "Say that you need it" },
};

export const parts: Part[] = [
  {
    id: "ask",
    name: "Ask",
    state: "today",
    question: "Can my code wait for an answer?",
    text: "From a component, a store, a route or a plain function. One line opens the dialog, and the answer comes back to it.",
    page: "/guides/open-from-anywhere",
  },
  {
    id: "frameworks",
    name: "Frameworks",
    state: "today",
    question: "Does it work with my framework?",
    text: "With React, Vue, Svelte, Solid, Angular, Preact, Lit and Alpine, or with none of them.",
    page: "/frameworks",
  },
  {
    id: "libraries",
    name: "Your look",
    state: "today",
    question: "Can I keep my UI library?",
    text: "Base UI, React Aria, Radix and shadcn/ui, UI SDK, the dialog element of the browser, or your own markup.",
    page: "/ui",
  },
  {
    id: "line",
    name: "In line",
    state: "today",
    question: "What if three things ask at once?",
    text: "Show one after another, see what waits, and take something out of the line.",
    page: "/guides/one-at-a-time",
  },
  {
    id: "closing",
    name: "Unsaved work",
    state: "today",
    question: "What if somebody closes a half-written form?",
    text: "Ask before Escape or a button closes it. After a no, the dialog stays, and so does the text.",
    page: "/guides/ask-before-closing",
  },
  {
    id: "data",
    name: "Data",
    state: "today",
    question: "Can a dialog load and save?",
    text: "It loads while it opens, shows an error, and tries again. And it stays open until the server has saved.",
    page: "/guides/load-data",
  },
  {
    id: "inside",
    name: "Inside",
    state: "today",
    question: "Can a dialog open another one?",
    text: "As deep as you like. When the outer one goes, the inner ones go along.",
    page: "/guides/one-inside-another",
  },
  {
    id: "panel",
    name: "Panel",
    state: "today",
    question: "What is open right now?",
    text: "A panel for TanStack Devtools shows every layer and what waits, and closes it for you.",
    page: "/guides/inspect",
  },
  {
    id: "types",
    name: "Types",
    state: "today",
    question: "Does my editor tell me when nobody answered?",
    text: "The component names what it gets and what it answers. The code that asks knows both, and has to check when there may be no answer.",
    page: "/concepts/keys-and-types",
  },
  {
    id: "react-native",
    name: "React Native",
    state: "today",
    question: "Does it work in React Native?",
    text: "Yes, with the package for React. It is tested on iOS, and Android comes next.",
    page: "/guides/react-native",
  },
  {
    id: "solid-2",
    name: "Solid 2",
    state: "made",
    question: "Does it work with Solid 2?",
    text: "Layers works with Solid 1 today. Support for Solid 2 is being built.",
    work: 101,
  },
  {
    id: "server",
    name: "Server",
    state: "idea",
    question: "Can a dialog be on the page from the start?",
    text: "Open a layer on the server, send it with the page, and go on with it in the browser.",
  },
  {
    id: "more-frameworks",
    name: "Yours?",
    state: "idea",
    question: "Can you support my framework too?",
    text: "Qwik and Marko, for example. Four functions are enough to connect one, and a package makes it easy.",
  },
];
