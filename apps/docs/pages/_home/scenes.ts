/**
 * What the home page shows of Layers, as texts and questions. `demo.ts` runs them with the
 * real core, and the stage in `_signature/` draws them.
 */
export interface Answer {
  label: string;
  /** What the code gets. */
  value: unknown;
  /** The one that stands out. */
  main?: boolean;
}

export interface Ask {
  title: string;
  text: string;
  answers: readonly Answer[];
  /** A text to change. The answer of the main button is what stands in it. */
  field?: string;
  /** Comes in place of the text, a moment after it opened. */
  loads?: string;
  /** A button that opens the question of another line inside of this one. */
  inside?: { label: string; line: number };
  /** Leaves on its own, with this answer. */
  leaves?: { after: number; value: unknown };
}

export interface Line {
  file: string;
  code: string;
  /** A line without a question waits for something else, such as loading. */
  ask?: Ask;
}

export type SceneId =
  | "several"
  | "in-line"
  | "unsaved"
  | "loads"
  | "inside"
  | "toast";

export interface Scene {
  id: SceneId;
  label: string;
  text: string;
  lines: readonly Line[];
}

export const scenes: readonly Scene[] = [
  {
    id: "several",
    label: "Several at once",
    text: "Three files ask. Answer in any order, and each line gets its own answer.",
    lines: [
      {
        file: "files.ts",
        code: "const ok = await remove.open()",
        ask: {
          title: "Delete 3 files?",
          text: "This can’t be undone.",
          answers: [
            { label: "Keep them", value: false },
            { label: "Delete", value: true, main: true },
          ],
        },
      },
      {
        file: "router.ts",
        code: "const leave = await guard.open()",
        ask: {
          title: "Leave this page?",
          text: "Your text isn’t sent yet.",
          answers: [
            { label: "Stay", value: false },
            { label: "Leave", value: true, main: true },
          ],
        },
      },
      {
        file: "share.ts",
        code: "const role = await share.open()",
        ask: {
          title: "What may Ada do?",
          text: "You can change it later.",
          answers: [
            { label: "Read", value: "read" },
            { label: "Edit", value: "edit", main: true },
          ],
        },
      },
    ],
  },
  {
    id: "in-line",
    label: "One by one",
    text: "All three ask at the same time. One is shown, the others wait their turn.",
    lines: [
      {
        file: "terms.ts",
        code: "const agreed = await terms.open()",
        ask: {
          title: "The terms changed",
          text: "Please have a look.",
          answers: [
            { label: "Not yet", value: false },
            { label: "Agree", value: true, main: true },
          ],
        },
      },
      {
        file: "tour.ts",
        code: "const tour = await welcome.open()",
        ask: {
          title: "Take the tour?",
          text: "It has four steps.",
          answers: [
            { label: "Skip", value: false },
            { label: "Start", value: true, main: true },
          ],
        },
      },
      {
        file: "news.ts",
        code: "const news = await letter.open()",
        ask: {
          title: "Get our letter?",
          text: "Once a month, by mail.",
          answers: [
            { label: "No", value: false },
            { label: "Yes", value: true, main: true },
          ],
        },
      },
    ],
  },
  {
    id: "unsaved",
    label: "Unsaved work",
    text: "Close it with a changed name. A second question comes first, and decides.",
    lines: [
      {
        file: "profile.ts",
        code: "const name = await rename.open()",
        ask: {
          title: "Your name",
          text: "",
          field: "Ada Lovelace-Byron",
          answers: [
            { label: "Close", value: undefined },
            { label: "Save", value: "", main: true },
          ],
        },
      },
      {
        file: "rename.ts",
        code: "call.addBlocker(() => sure.open())",
        ask: {
          title: "Throw it away?",
          text: "The new name isn’t saved.",
          answers: [
            { label: "Go on editing", value: false },
            { label: "Throw away", value: true, main: true },
          ],
        },
      },
    ],
  },
  {
    id: "loads",
    label: "Loads its data",
    text: "It opens at once and fills itself. The code still waits on one line.",
    lines: [
      {
        file: "team.ts",
        code: "const next = await person.open({ id })",
        ask: {
          title: "Ada Lovelace",
          text: "Loading…",
          loads: "12 projects. Here since 2019.",
          answers: [
            { label: "Close", value: undefined },
            { label: "Write to Ada", value: "write", main: true },
          ],
        },
      },
      { file: "person.ts", code: "loadFn: () => fetchPerson(id)" },
    ],
  },
  {
    id: "inside",
    label: "One inside",
    text: "A dialog asks something itself. Close the outer one, and the inner one goes too.",
    lines: [
      {
        file: "team.ts",
        code: "const sent = await invite.open()",
        ask: {
          title: "Invite Grace",
          text: "Role: not chosen",
          inside: { label: "Choose a role", line: 1 },
          answers: [
            { label: "Close", value: false },
            { label: "Send", value: true, main: true },
          ],
        },
      },
      {
        file: "invite.ts",
        code: "const role = await group.open(roles)",
        ask: {
          title: "Which role?",
          text: "You can change it later.",
          answers: [
            { label: "Guest", value: "guest" },
            { label: "Editor", value: "editor", main: true },
          ],
        },
      },
    ],
  },
  {
    id: "toast",
    label: "A toast",
    text: "It leaves on its own after six seconds. Undo is an answer like any other.",
    lines: [
      {
        file: "archive.ts",
        code: "const undo = await toast.open()",
        ask: {
          title: "Letter archived",
          text: "",
          leaves: { after: 6000, value: false },
          answers: [{ label: "Undo", value: true, main: true }],
        },
      },
      {
        file: "upload.ts",
        code: "const show = await toast.open()",
        ask: {
          title: "Photo uploaded",
          text: "",
          leaves: { after: 6000, value: false },
          answers: [{ label: "Show", value: true, main: true }],
        },
      },
    ],
  },
];
