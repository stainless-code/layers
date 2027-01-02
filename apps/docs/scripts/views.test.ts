import { describe, expect, test } from "bun:test";

import { onlyView, VIEW_END, viewsIn } from "./views";

const NAMES = ["React", "Vue", "Lit"];
const page = [
  "Before.",
  "### React",
  "```tsx",
  "### Vue",
  "```",
  "#### More",
  "Only React.",
  VIEW_END,
  "### Vue",
  "Only Vue.",
  VIEW_END,
  "After, for everybody.",
  "### Another heading",
  "Also for everybody.",
].join("\n");

describe("views of a page", () => {
  test("names what is there", () => {
    expect(viewsIn(page, NAMES)).toEqual(["React", "Vue"]);
    expect(viewsIn("### Else", NAMES)).toEqual([]);
  });

  test("the text after the last view is in every file", () => {
    for (const name of ["React", "Vue"]) {
      const own = onlyView(page, name, NAMES);
      expect(own).toContain("Before.");
      expect(own).toContain("After, for everybody.");
      expect(own).toContain("Also for everybody.");
    }
  });

  test("each file has its own view and no other", () => {
    const react = onlyView(page, "React", NAMES);
    expect(react).toContain("Only React.");
    expect(react).toContain("#### More");
    expect(react).not.toContain("Only Vue.");
    const vue = onlyView(page, "Vue", NAMES);
    expect(vue).toContain("Only Vue.");
    expect(vue).not.toContain("Only React.");
    expect(vue).not.toContain("```");
  });
});
