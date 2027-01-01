import { NOTES } from "./notes";
import type { Note } from "./notes";

/** The page of a release, as Blume has it. */
interface Entry {
  body?: string;
  data: {
    description?: string;
    date?: Date | string;
    changelog?: { version?: string };
  };
}

export interface Release extends Note {
  version: string;
  date: Date;
  /** The address of its page, below the base of the site. */
  route: string;
  /** The first words of each change. */
  points: string[];
  /** A few corrections. Its points stand on its own page. */
  isSmall: boolean;
  /** Where it says what to look at before you update, when there is something. */
  work?: string;
}

export const BEFORE = "## Look at this before you update";

/** Below zero when `a` is the older one. */
export const compare = (a: string, b: string): number =>
  a.localeCompare(b, "en", { numeric: true });

/** Every release, by number, the newest first. */
export const toReleases = (entries: readonly Entry[]): Release[] =>
  entries
    .flatMap(({ body = "", data }) => {
      const { changelog, date, description = "" } = data;
      const version = changelog?.version;
      if (!version || !date) return [];
      const route = `/changelog/${version.replaceAll(".", "-")}`;
      const changes = body
        .split("\n## Packages")[0]!
        .replace(
          new RegExp(`^${BEFORE}\\n[\\s\\S]*?(?=^## |$(?![\\s\\S]))`, "mu"),
          "",
        );
      const points = [...changes.matchAll(/^- (?:\*\*(.+?)\*\*|(.+))/gmu)].map(
        ([, bold, line]) => (bold ?? line ?? "").replace(/[.,:]$/u, ""),
      );
      return [
        {
          ...(NOTES[version] ?? { headline: description }),
          version,
          date: new Date(date),
          route,
          points,
          isSmall: points.length < 4 && !version.endsWith(".0"),
          ...(body.includes(BEFORE)
            ? { work: `${route}#look-at-this-before-you-update` }
            : {}),
        },
      ];
    })
    .toSorted((a, b) => compare(b.version, a.version));
