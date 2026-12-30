/**
 * A page can have code in several versions: for frameworks, for agents, for systems. In the
 * Markdown file, each version stands under a heading with its name, up to `VIEW_END`.
 * What comes after that belongs to everybody again.
 */
export const VIEW_END = "{/* end of view */}";

interface Line {
  line: string;
  /** The version that it belongs to. Without one, it is for all of them. */
  of?: string;
}

function linesOf(page: string, names: readonly string[]): Line[] {
  let of: string | undefined;
  let isCode = false;
  return page.split("\n").map((line) => {
    if (/^ {0,3}```/u.test(line)) isCode = !isCode;
    if (isCode) return { line, of };
    if (line === VIEW_END) {
      of = undefined;
      return { line };
    }
    const [, title = ""] = /^### (.+)$/u.exec(line) ?? [];
    if (names.includes(title)) of = title;
    return { line, of };
  });
}

/** The versions that a page has, in the order of `names`. */
export function viewsIn(page: string, names: readonly string[]): string[] {
  const lines = linesOf(page, names);
  return names.filter((name) => lines.some(({ of }) => of === name));
}

/** The page with one version, and everything that is for all of them. */
export const onlyView = (
  page: string,
  name: string,
  names: readonly string[],
): string =>
  linesOf(page, names)
    .filter(({ of }) => of === undefined || of === name)
    .map(({ line }) => line)
    .join("\n");
