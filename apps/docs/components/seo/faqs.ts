/** The questions of the help page: there, for agents, and as FAQ data for search engines. */
export const FAQS = [
  {
    question: "Why does nothing appear when I open a dialog?",
    answer:
      'Something has to draw it. Put a `StackOutlet` into your app, [or what your framework has instead](/frameworks#what-differs). If your options name a `stack`, the outlet needs the same name: `<StackOutlet stack="toasts" />`. While you develop, the console says `Nothing shows the stack …` and names the other stacks. On a stack that [shows one at a time](/guides/one-at-a-time), the layer may still wait for the one before.',
  },
  {
    question: "What do “No StackProvider found” and “No LayerClient” mean?",
    answer:
      "The code that asks is outside of the part that holds what is open. Put the provider around your whole app. In [Vue](/frameworks/vue), a component can’t ask with the client that it provides itself, so ask one component below.",
  },
  {
    question: "What does “No component for layer” mean?",
    answer:
      "The outlet found an open layer and doesn’t know how to draw it. Give the options a `component`, or [draw the layers yourself](/guides/draw-it-yourself).",
  },
  {
    question: "Why does the answer never come?",
    answer:
      "The line waits until `call.end` is called. Often Escape has closed the `<dialog>` in the browser, but your component didn’t answer: handle its `cancel` event, [as in this example](/ui/dialog-element). Or a [blocker](/guides/ask-before-closing) said no.",
  },
  {
    question: "Why does my dialog stay open? Why won’t it close?",
    answer:
      "Often a [blocker](/guides/ask-before-closing) said no, or it still waits for its own answer. `dismiss` closes the one on top with this key: opened twice, the same dialog lies below. A layer that waits in line needs its `id`, or [`cancelQueued`](/guides/one-at-a-time). `dismissAll` closes one stack, so [give it the name](/guides/close-everything).",
  },
  {
    question: "Why is the answer undefined?",
    answer:
      "Someone closed the dialog without one: `call.end()` sends `undefined`, and so does `dismissAll()`. Allow it in the type, such as `string | undefined`, and check for it where you ask.",
  },
  {
    question: "Why does the same dialog open twice?",
    answer:
      "Each `open` opens one more, for example after a double click. They lie exactly on top of each other, so it looks as if a button had to be clicked twice. `upsert` changes the open one instead: [Change what is already open](/guides/change-what-is-open).",
  },
  {
    question: "What is a LayerCancelledError?",
    answer:
      "The layer went away without an answer, because `cancelAll` was called, or because the dialog or the component that it belongs to went away. It isn’t a failure. [See how to tell them apart](/guides/errors).",
  },
  {
    question: "Why is the focus gone after the dialog closes?",
    answer:
      "The browser gives it back when `close()` runs on the `<dialog>` before it leaves the page. [The example shows where](/ui/dialog-element). UI libraries have their own way, and [Layers with your UI library](/ui) names it.",
  },
  {
    question: "Why does a toast stay longer when another one comes?",
    answer:
      "Its timer starts again with every render. `call` is a new object each time, so leave it out of the list of the effect. [The toast example](/examples/toast) does that.",
  },
  {
    question: "Can I ask from code that isn’t a component?",
    answer:
      "Yes: from a store, a route or a request. Create the client in a file of its own, and [open from any code](/guides/open-from-anywhere). On a server, each request needs its own client.",
  },
  {
    question: "Does Layers bring dialogs that look good?",
    answer:
      "No, it draws nothing. It opens, waits and answers. The look comes from you or from your [UI library](/ui), and the [examples](/examples) have markup to start with.",
  },
  {
    question: "How big is it?",
    answer:
      "Everything for one confirm dialog in React is 6.5 kB, minified and compressed. All of the core is 6.1 kB, and the package for React 1.9 kB. The core has no dependencies. [Next to other packages](/compare#size).",
  },
  {
    question: "Is it accessible?",
    answer:
      "That depends on what you draw. The examples use the `<dialog>` element, which keeps the focus inside, closes with Escape and is announced as a dialog. They are tested with the keyboard in all frameworks.",
  },
  {
    question: "Do I need TypeScript?",
    answer:
      "No, everything works in plain JavaScript. With TypeScript, your editor knows what a dialog gets and what it answers.",
  },
  {
    question: "Can I use it at work, and what does it cost?",
    answer:
      "Yes, and nothing: it is open source under the MIT licence. It is before version 1.0, so a minor release can change something. [What to expect until then](/concepts/principles).",
  },
];
