import type { ComponentType } from "react";

/**
 * The examples that run in a page: the React files of `apps/examples`, by their folder.
 * The server draws them, and the browser loads them when somebody gets there.
 */
export const demos = {
  "ask-before-closing": () =>
    import("../../../examples/ask-before-closing/react/App"),
  "confirm-dialog": () => import("../../../examples/confirm-dialog/react/App"),
  drawer: () => import("../../../examples/drawer/react/App"),
  "form-dialog": () => import("../../../examples/form-dialog/react/App"),
  menu: () => import("../../../examples/menu/react/App"),
  progress: () => import("../../../examples/progress/react/App"),
  "several-steps": () => import("../../../examples/several-steps/react/App"),
  toast: () => import("../../../examples/toast/react/App"),
  "unsaved-changes": () =>
    import("../../../examples/unsaved-changes/react/App"),
  "one-at-a-time": () => import("../../../examples/one-at-a-time/react/App"),
  "load-data": () => import("../../../examples/load-data/react/App"),
  "save-before-closing": () =>
    import("../../../examples/save-before-closing/react/App"),
  "one-inside-another": () =>
    import("../../../examples/one-inside-another/react/App"),
  "draw-it-yourself": () =>
    import("../../../examples/draw-it-yourself/react/App"),
} satisfies Record<string, () => Promise<{ default: ComponentType }>>;

export type Demo = keyof typeof demos;
