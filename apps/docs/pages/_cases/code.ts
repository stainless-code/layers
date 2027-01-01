/** The code beside a case: the file that runs, without its imports. */
import type { Face } from "./shown/face";

export interface Shown {
  file: string;
  note: string;
  lines: readonly string[];
  /** The line that waits or is told something, if it is marked. */
  marked?: number;
}

const WORDS =
  /(\/\/.*$)|(`[^`]*`|"[^"]*")|\b(import|from|export|async|function|const|await|if|else|new|void|return|type)\b|\b(\d+)\b/gu;
const escapeText = (text: string): string =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
const paint = (line: string): string =>
  escapeText(line).replaceAll(WORDS, (word, comment, text, key) => {
    const kind = comment ? "comment" : text ? "text" : key ? "key" : "number";
    return `<span class="${kind}">${word}</span>`;
  });

export const show = (
  file: string,
  note: string,
  source: string,
  mark?: string,
): Shown => {
  const lines = source
    .replace(/^(?:import [^;]*;\n)+\n?/u, "")
    .trimEnd()
    .split("\n");
  const marked = mark ? lines.findIndex((line) => line.includes(mark)) : -1;
  if (mark && marked === -1) throw new Error(`${file} has no "${mark}"`);
  return {
    file,
    note,
    lines: lines.map(paint),
    ...(marked !== -1 && { marked }),
  };
};

export const FACES = {
  dialog: "Dialog",
  drawer: "Drawer",
  toast: "Toast",
  terminal: "Terminal",
  test: "No screen, a test",
} as const;
export type FaceName = keyof typeof FACES;
export type Faces = Record<Exclude<FaceName, "test">, Face>;
