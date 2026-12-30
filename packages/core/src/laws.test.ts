import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";

import fc from "fast-check";

import { play } from "../laws/play";
import type { Action, Setup } from "../laws/play";
import { judge, LAWS, report } from "../laws/rules";
import type { Broken, Law } from "../laws/rules";

// The rules of Layers, checked with thousands of histories that nobody wrote down.
// docs/architecture.md § The rules that always hold says what to do when one breaks.

interface History {
  setup: Setup;
  actions: Action[];
}

const one = fc.constantFrom;
const of = fc.nat(7);
const often = fc.boolean();
const rarely = one(false, false, false, true);
const act = (weight: number, shape: Record<string, fc.Arbitrary<unknown>>) => ({
  weight,
  arbitrary: fc.record({
    rest: one(true, true, false),
    ...shape,
  }) as unknown as fc.Arbitrary<Action>,
});
const layer = {
  key: one(0, 1),
  upsert: rarely,
  load: rarely,
  exit: one(0, 0, 10),
};

const SIMPLE = [
  act(8, {
    do: one("open"),
    stack: one(0, 0, 1),
    enter: one(0, 0, 10),
    ...layer,
  }),
  act(6, {
    do: one("dismiss"),
    of,
    by: one("layer", "layer", "key", "id"),
    force: rarely,
  }),
  act(3, { do: one("update"), of, by: one("layer", "key", "id") }),
  act(1, { do: one("cancelQueued"), of, byId: often }),
  act(2, {
    do: one("dismissAll"),
    stack: of,
    mode: one("skipBlocked", "stopAtBlocked", "force"),
  }),
  act(1, { do: one("cancelAll"), stack: of }),
];
const ACTION = fc.oneof(
  ...SIMPLE,
  act(2, { do: one("child"), of, ...layer }),
  act(5, {
    do: one("block"),
    of,
    where: one("layer", "layer", "stack"),
    says: one("asks", "asks", "asks", "yes", "no", "throws"),
  }),
  act(5, { do: one("answer"), of, says: one("yes", "yes", "no", "throws") }),
  act(3, { do: one("load"), of, ok: often }),
  act(2, { do: one("settle"), of }),
  act(3, { do: one("pass") }),
  act(2, { do: one("listen"), does: fc.oneof(...SIMPLE) }),
);
const HISTORIES: fc.Arbitrary<History> = fc.record({
  setup: fc.record({
    one: one("block", "block", "advance", "parallel"),
    two: one("block", "parallel"),
    gc: rarely,
  }) as fc.Arbitrary<Setup>,
  actions: fc.array(ACTION, { maxLength: 30, size: "max" }),
});

const { LAWS_RUNS, LAWS_HISTORY, LAWS_SEED } = process.env;
const COMMAND = "bun test packages/core/src/laws.test.ts";

interface Known {
  law: Law;
  /** Whether this may be why `broken` shows up in a history. */
  mayBreak: (broken: Broken, all: Broken[], history: History) => boolean;
  /** The shortest history that shows it. */
  actions: object[];
}

/** What is broken today. A line goes with its fix, and a test insists on it. */
const KNOWN: Record<string, Known> = {
  "a subscriber that closes while it is told of `dismissing` asks twice": {
    law: "asked",
    mayBreak: ({ law }, all, { actions }) =>
      actions.some((a) => a.do === "listen") &&
      (law === "asked" ||
        (law === "refused" && all.some((b) => b.law === "asked"))),
    actions: [
      { do: "open" },
      { do: "block", says: "asks" },
      { do: "listen", does: { do: "dismiss", of: 0, by: "layer" } },
      { do: "dismiss", of: 0, by: "layer" },
    ],
  },
  "a child opened after its parent has gone stays": {
    law: "children",
    mayBreak: ({ law, isLate }) => law === "children" && !!isLate,
    actions: [
      { do: "open" },
      { do: "dismiss", of: 0, by: "layer" },
      { do: "child", of: 0 },
    ],
  },
};

async function check(history: History) {
  const facts = await play(history.setup, history.actions);
  const all = judge(facts);
  const broken = all.find(
    (b) =>
      LAWS_HISTORY ||
      !Object.values(KNOWN).some((k) => k.mayBreak(b, all, history)),
  );
  if (broken)
    throw report(broken, history, COMMAND, LAWS_HISTORY ? facts : undefined);
}

describe("the rules of Layers", () => {
  if (LAWS_HISTORY) {
    it("hold for LAWS_HISTORY", () =>
      check(JSON.parse(LAWS_HISTORY) as History));
    return;
  }

  it("hold for generated histories", async () => {
    // The same ones each time, so that no pull request fails by chance.
    const options = LAWS_RUNS
      ? {
          numRuns: Number(LAWS_RUNS),
          ...(LAWS_SEED && { seed: Number(LAWS_SEED) }),
        }
      : { numRuns: 15_000, seed: 1 };
    const { errorInstance, numRuns } = await fc.check(
      fc.asyncProperty(HISTORIES, check),
      options,
    );
    if (!errorInstance) return;
    (errorInstance as Error).message += `\nFound by history ${numRuns}.`;
    throw errorInstance;
  }, 3_600_000);

  for (const [name, { law, actions }] of Object.entries(KNOWN))
    it(`still breaks "${law}": ${name}. If not, take it out of KNOWN`, async () => {
      const facts = await play(
        { one: "block", two: "block", gc: false },
        actions.map((action) => {
          const whole = {
            rest: true,
            stack: 0,
            key: 0,
            of: 0,
            where: "layer",
            exit: 0,
          };
          return { ...whole, ...action } as unknown as Action;
        }),
      );
      expect(judge(facts).map((b) => b.law)).toContain(law);
    });

  it("are promised in the words that they quote", () => {
    for (const [words, place] of Object.values(LAWS)) {
      const text = readFileSync(
        new URL(`../../../${place}`, import.meta.url),
        "utf8",
      );
      expect(text.replace(/\s+/g, " ")).toContain(words);
    }
  });
});
