/** The words of the three cases, for the page and for the Markdown that agents read. */
export const cases = [
  {
    id: "faces",
    name: "One line, many faces",
    problem:
      "A question is written into the dialog that asks it. New look, new code.",
    answer:
      "The line only wants the answer. Change the look, even while it waits, and the line never notices.",
    job: "How it looks, where the focus goes, what Escape does and what a screen reader says. Layers draws nothing. Your UI library is good at that.",
    hint: "no word about how it looks",
    guide: { href: "/ui", label: "Who draws it" },
  },
  {
    id: "export",
    name: "The export that carries on",
    problem:
      "The progress lives in the page that started it. Leave the page, and it’s gone.",
    answer:
      "A plain function opens the card and keeps changing it. Go to another tab of the app, hide it, scroll on: it’s still there.",
    job: "The work itself. Layers keeps the card, not the export: reload the page, and both are gone. Closing the card stops the work only because the code says so, with closed.then.",
    hint: "the page isn’t in here",
    guide: {
      href: "/guides/change-what-is-open",
      label: "Change what is open",
    },
  },
  {
    id: "undo",
    name: "Delete, with a way back",
    problem:
      "An undo needs a timer, a list of what’s pending, and a callback for each.",
    answer:
      "One line waits until the toast is closed, by a click or by its clock. Delete three files, and three lines wait, each for its own.",
    job: "The clock. Layers has none: it’s in the toast, and stands still while you point at it or tab into it. Close the page before the time is up, and the server never hears of it.",
    hint: "one for each file",
    guide: { href: "/examples/toast", label: "Build a toast" },
  },
] as const;
