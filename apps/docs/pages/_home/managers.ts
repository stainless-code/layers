/**
 * The package manager of the visitor. The home page and the tabs of the docs remember it in
 * the same place. The names are Blume's, and a test compares them: its own list would bring
 * a parser of commands into the browser.
 */
export const MANAGERS = ["npm", "pnpm", "yarn", "bun", "nub", "aube"] as const;
const KEY = "layers-package-manager";
/** What Blume's tabs tell each other when one is chosen. */
const TABS = "blume-tabs-change";

const isManager = (name: unknown): name is string =>
  (MANAGERS as readonly unknown[]).includes(name);

export const readManager = (): string => {
  try {
    const kept = localStorage.getItem(KEY);
    return isManager(kept) ? kept : MANAGERS[0];
  } catch {
    return MANAGERS[0];
  }
};
export const keepManager = (name: string): void => {
  try {
    localStorage.setItem(KEY, name);
  } catch {
    // The command is right, and the next page starts with npm.
  }
};

/** Opens the install tabs of a page with the last choice, and keeps the next one. */
export const followTabs = (): void => {
  document.addEventListener(TABS, (event) => {
    const { title } = (event as CustomEvent<{ title?: string }>).detail;
    if (isManager(title)) keepManager(title);
  });
  document.addEventListener("astro:page-load", () => {
    const title = readManager();
    if (title !== MANAGERS[0])
      document.dispatchEvent(new CustomEvent(TABS, { detail: { title } }));
  });
};
