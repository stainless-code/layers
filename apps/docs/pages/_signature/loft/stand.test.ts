import { expect, test } from "bun:test";

import type { CueState } from "../../_home/cues";
import { lineOf, standOf, wordsFor } from "./stand";

const state = (is: CueState["is"], got?: unknown): CueState => ({
  is,
  percent: 35,
  ...(got !== undefined && { got: { value: got } }),
});

test("what is open hangs low, what waits is ready, the rest is up", () => {
  const states = (["open", "closed", "leaving", "in line"] as const).map((is) =>
    state(is),
  );
  expect(standOf(states, 0).hangs).toEqual(["down", "up", "up", "ready"]);
});

test("the edge of the page has the line, and then its answer", () => {
  const states = ["open", "open", "open", "open"] as const;
  const before = states.map((is) => state(is));
  expect(lineOf(before, 1).code).toBe("const ok = await remove.open()");
  expect(lineOf(before, 2).code).toBe("upload.update({ percent: 35 })");
  const after = [state("open"), state("closed", false), ...before.slice(2)];
  expect(lineOf(after, 1)).toEqual({
    file: "files.ts",
    code: "const ok = ",
    value: "false",
  });
});

test("each state has its word", () => {
  expect(wordsFor(state("open"), 0)).toBe("open");
  expect(wordsFor(state("open"), 1)).toBe("waits");
  expect(wordsFor(state("open"), 2)).toBe("35 %");
  expect(wordsFor(state("in line"), 3)).toBe("in line");
  expect(wordsFor(state("closed", "Ada"), 3)).toBe('= "Ada"');
  expect(wordsFor(state("closed"), 3)).toBe("run");
});
