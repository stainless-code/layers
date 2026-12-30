interface Release {
  version: string;
  /** A date, or its text, such as `2026-12-30`. */
  day: Date | string;
}

/** Sorts releases for the changelog. Two of the same day go by their number. */
export const newestFirst = (a: Release, b: Release): number =>
  Number(new Date(b.day)) - Number(new Date(a.day)) ||
  b.version.localeCompare(a.version, "en", { numeric: true });
