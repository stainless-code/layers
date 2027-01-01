/**
 * What the changelog says about a release in fewer words than its own page. A release
 * without a note shows the description of its page.
 */
export interface Note {
  headline: string;
  /** What to look at before you update, from the page of the release. */
  before?: string;
  /** A fault that some should fix at once, with the part of the page that explains it. */
  urgent?: { for: string; text: string; part: string };
  /** Published without the built files. */
  isBroken?: boolean;
}

export const NOTES: Record<string, Note> = {
  "0.3.1": {
    headline: "Layers says it when nothing draws your dialog",
    before: "Update the core and the package of your framework together.",
    urgent: {
      for: "Solid on a server",
      text: "A visitor could get to see the dialog of another visitor.",
      part: "#solid-on-a-server-update-now",
    },
  },
  "0.3.0": {
    headline: "Your editor knows the answer of every dialog",
    before:
      "Run your type check. `dismiss` asks for an answer now, unless its type allows `undefined`.",
  },
  "0.2.6": {
    headline: "Dialogs appear in Angular 17 and 18",
    before:
      "Does your app install the core itself? Update it together with the package of your framework.",
  },
  "0.2.5": {
    headline: "A layer that waits in line can be closed",
    before:
      "`dismiss` on a handle means what is on screen. To close a waiting layer, pass its `id`.",
  },
  "0.2.4": {
    headline: "No answer needed where the type allows none",
    before:
      "`dismiss` and `cancelQueued` ask for an answer when the type has no `undefined`.",
  },
  "0.2.3": {
    headline: "Code that waits hears when its dialog was cancelled",
    before:
      "When the outer dialog closes, code that waits for an inner one gets an error. Catch it there.",
  },
  "0.2.2": { headline: "The packages contain their built files again" },
  "0.2.1": { headline: "A panel that shows what is open", isBroken: true },
  "0.2.0": {
    headline: "One handle for each kind of layer",
    before: "`useLayer` and `useStack` take their options in another way.",
    isBroken: true,
  },
  "0.1.0": { headline: "The first release" },
};
