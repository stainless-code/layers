import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";

import fc from "fast-check";

import { play } from "../laws/play";
import type { Action, Setup } from "../laws/play";
import { judge, LAWS, report } from "../laws/rules";
import type { Broken, Fact, Law } from "../laws/rules";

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
  load: one("no", "no", "no", "no", "asks", "asks", "throws"),
  exit: one(0, 0, 10),
};

const SIMPLE = [
  act(8, {
    do: one("open"),
    stack: one(0, 0, 0, 1),
    enter: one(0, 0, 10),
    ...layer,
  }),
  act(6, {
    do: one("dismiss"),
    of,
    by: one("layer", "layer", "key", "id"),
    force: rarely,
    silent: rarely,
  }),
  act(3, { do: one("update"), of, by: one("layer", "key", "id") }),
  act(2, { do: one("cancelQueued"), of, byId: often }),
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
  act(1, { do: one("unblock"), of }),
  act(5, { do: one("answer"), of, says: one("yes", "yes", "no", "throws") }),
  act(3, { do: one("load"), of, ok: often }),
  act(2, { do: one("settle"), of }),
  act(3, { do: one("pass") }),
  act(2, { do: one("listen"), does: fc.oneof(...SIMPLE) }),
  // Few, since what follows a throw is not judged while #130 is open.
  act(1, { do: one("throws"), from: one("subscribe", "notify") }),
);
const HISTORIES: fc.Arbitrary<History> = fc.record({
  setup: fc.record({
    one: one("block", "block", "block", "advance", "parallel"),
    two: one("block", "parallel"),
    gc: often,
  }) as fc.Arbitrary<Setup>,
  actions: fc.array(ACTION, { maxLength: 30, size: "max" }),
});

const { LAWS_RUNS, LAWS_HISTORY, LAWS_SEED } = process.env;
const COMMAND = "bun test packages/core/src/laws.test.ts";

interface Ticket {
  law: Law;
  /** Short histories that show it. Once it is fixed, they hold. */
  shows: object[][];
  /**
   * While it is open: whether it may be why `broken` shows up. A fix takes this out, and
   * then `shows` must hold. If only some of them do, the fix is half.
   */
  mayBreak?: (broken: Broken, all: Broken[], facts: Fact[]) => boolean;
}

const child = (more: object) => [
  { do: "open" },
  { do: "dismiss", by: "layer" },
  { do: "child", ...more },
];
const thrown = (...actions: object[]) => [
  { do: "throws", from: "subscribe" },
  ...actions,
];

/** What the rules have found. */
const TICKETS: Record<string, Ticket> = {
  "#126 a child opened after its parent has gone stays": {
    law: "children",
    shows: [child({}), child({ upsert: true }), child({ load: "asks" })],
    mayBreak: ({ law, isLate }) => law === "children" && !!isLate,
  },
  "#127 a subscriber that closes while it is told of `dismissing` asks twice": {
    law: "asked",
    shows: [
      [
        { do: "open" },
        { do: "block", says: "asks" },
        { do: "listen", does: { do: "dismiss", of: 0, by: "layer" } },
        { do: "dismiss", by: "layer" },
      ],
      [
        { do: "open" },
        { do: "block", says: "asks" },
        { do: "listen", does: { do: "dismissAll", stack: 0 } },
        { do: "dismiss", by: "layer" },
      ],
    ],
    // Only the layer that was closed from there, and what follows from asking twice.
    mayBreak: ({ law, of: id }, all, facts) =>
      facts.some((f) => f.is === "reentered" && f.layer === id) &&
      (law === "asked" ||
        (law === "refused" &&
          all.some((b) => b.law === "asked" && b.of === id))),
  },
  "#130 a listener that throws keeps a layer from ever answering": {
    law: "answered",
    shows: [
      thrown({ do: "open" }),
      [{ do: "open" }, ...thrown({ do: "dismiss", by: "layer" })],
      [{ do: "open" }, ...thrown({ do: "update", by: "layer" })],
      [
        { do: "open" },
        { do: "open" },
        ...thrown({ do: "cancelQueued", of: 1, byId: true }),
      ],
    ],
    // Nothing that a history shows before a listener has really thrown.
    mayBreak: ({ at }, _, facts) => {
      const first = facts.findIndex((f) => f.is === "threw");
      return first !== -1 && at > first;
    },
  },
};

async function check(history: History) {
  const facts = await play(history.setup, history.actions);
  const all = judge(facts);
  const broken = all.find(
    (b) =>
      LAWS_HISTORY ||
      !Object.values(TICKETS).some((t) => t.mayBreak?.(b, all, facts)),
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

  for (const [name, { law, shows, mayBreak }] of Object.entries(TICKETS))
    it(`${mayBreak ? `still breaks "${law}". If only some still do, the fix is half` : "holds"}: ${name}`, async () => {
      const broken = [];
      for (const actions of shows) {
        const facts = await play(
          { one: "block", two: "block", gc: false },
          actions.map((action) => {
            const whole = {
              rest: true,
              stack: 0,
              key: 0,
              of: 0,
              where: "layer",
              mode: "skipBlocked",
              exit: 0,
            };
            return { ...whole, ...action } as unknown as Action;
          }),
        );
        broken.push(judge(facts).some((b) => b.law === law));
      }
      expect(broken).toEqual(shows.map(() => !!mayBreak));
    });

  it("are promised in the words that they quote", () => {
    for (const [words, place] of Object.values(LAWS)) {
      const text = readFileSync(
        new URL(`../../../${place}`, import.meta.url),
        "utf8",
      );
      // A sentence in a doc comment may go on after the `*` of the next line.
      expect(text.replace(/\s+(\* )?/g, " ")).toContain(words);
    }
  });
});
