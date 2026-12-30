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
  // A blocker that closes its own layer or another one, in this stack or the other.
  act(4, {
    do: one("block"),
    of,
    where: one("layer", "layer", "stack"),
    says: one("asks", "yes", "yes", "yes", "no"),
    closes: fc.record({
      to: one("own", "own", 0, 0, 1, 1, 2),
      how: one("dismiss", "dismiss", "dismiss", "force", "dismissAll"),
      waits: one(true, true, false),
    }),
  }),
  act(1, { do: one("unblock"), of }),
  act(5, { do: one("answer"), of, says: one("yes", "yes", "no", "throws") }),
  act(3, { do: one("load"), of, ok: often }),
  act(2, { do: one("settle"), of }),
  act(3, { do: one("pass") }),
  act(2, { do: one("listen"), does: fc.oneof(...SIMPLE) }),
  act(1, { do: one("throws"), from: one("subscribe", "notify", "stacks") }),
);
const HISTORIES: fc.Arbitrary<History> = fc.record({
  setup: fc.record({
    one: one("block", "block", "block", "advance", "parallel"),
    two: one("block", "parallel"),
    gc: often,
  }) as fc.Arbitrary<Setup>,
  actions: fc.array(ACTION, { maxLength: 30, size: "max" }),
});

const COMMAND = "bun test packages/core/src/laws.test.ts";

interface Ticket {
  law: Law;
  setup?: Partial<Setup>;
  /** Short histories that show it. Once it is fixed, they hold. */
  shows: object[][];
  /**
   * While it is open: whether it may be why `broken` shows up. A fix takes this out, and
   * then `shows` must hold. If only some of them do, the fix is half.
   */
  mayBreak?: (broken: Broken) => boolean;
}

const gone = [{ do: "open" }, { do: "dismiss", by: "layer" }];
/** A child opened after its parent has gone, plain, with `upsert` and with a load. */
const late = (...before: object[]) =>
  [{}, { upsert: true }, { load: "asks" }].map((more) => [
    ...before,
    { do: "child", ...more },
  ]);
const twice = (does: object) => [
  { do: "open" },
  { do: "block", says: "asks" },
  { do: "listen", does },
  { do: "dismiss", by: "layer" },
];
const thrown = (...actions: object[]) => [
  { do: "throws", from: "subscribe" },
  ...actions,
];

/** A group for the second layer, which waits behind the first. */
const waiting = (...after: object[]) => [
  { do: "open" },
  { do: "open" },
  { do: "child", of: 1 },
  ...after,
];
const dismissed = { do: "dismiss", by: "layer" };
/** A blocker that closes `to` and waits for it. */
const closing = (
  to: "own" | number,
  { how = "dismiss", says = "yes", of = 0, waits = true } = {},
) => ({ do: "block", of, says, closes: { to, how, waits } });

/** What the rules have found. */
const TICKETS: Record<string, Ticket> = {
  "#126 a child opened after its parent has gone stays": {
    law: "children",
    shows: late({ do: "open" }, { do: "child" }, gone[1]!),
  },
  "#145 a group that is made after its parent has gone never ends": {
    law: "children",
    shows: late(...gone),
    mayBreak: ({ law, isOrphan }) =>
      (law === "children" || law === "turnedAway") && !!isOrphan,
  },
  "#148 a waiting parent that is dismissed takes its child": {
    law: "children",
    shows: [waiting({ ...dismissed, of: 1 })],
  },
  "#148 a child of a waiting parent stays when the parent leaves the queue": {
    law: "children",
    shows: [
      waiting({ do: "cancelQueued", of: 0, byId: false }),
      waiting({ do: "dismissAll", stack: 0 }),
      waiting({ do: "cancelAll", stack: 0 }),
      // The group has not learned of its parent, also when that one is shown later.
      waiting(dismissed, dismissed, { do: "child", of: 7 }),
    ],
    // A `dismiss` cancels the children that are there, and stays judged.
    mayBreak: ({ law, isFromQueue, isDrained, isLate }) =>
      !!isFromQueue &&
      (law === "turnedAway" || (law === "children" && !!(isDrained || isLate))),
  },
  "#149 a blocker that waits for a close that it makes after an await": {
    law: "refused",
    setup: { one: "parallel" },
    shows: [
      // Its own layer, after an await.
      [
        { do: "open" },
        closing("own", { says: "asks" }),
        dismissed,
        { do: "answer", says: "yes" },
      ],
      // Its own layer, by `dismissAll`, which comes to another one first.
      [
        { do: "open" },
        { do: "open" },
        closing("own", { of: 1, how: "dismissAll" }),
        { ...dismissed, of: 1 },
      ],
      // Two layers, and the second blocker of one of them closes the other.
      [
        { do: "open" },
        { do: "open" },
        closing(1, { of: 0 }),
        { do: "block", of: 1, says: "yes" },
        closing(0, { of: 1 }),
        dismissed,
      ],
    ],
    mayBreak: ({ isStuckLate }) => !!isStuckLate,
  },
  "#154 a blocker that closes its own layer without waiting has the others asked twice":
    {
      law: "asked",
      shows: [
        [
          { do: "open" },
          closing("own", { waits: false }),
          { do: "block", where: "stack", says: "asks" },
          dismissed,
        ],
      ],
      mayBreak: ({ law, isUnwaited }) => law === "asked" && !!isUnwaited,
    },
  "#153 two blockers that close each other's layer hang when a listener closes the second":
    {
      law: "refused",
      shows: [
        [
          { do: "open" },
          { do: "open", stack: 1 },
          closing(1, { of: 0 }),
          closing(0, { of: 1 }),
          { do: "listen", does: { ...dismissed, of: 1 } },
          dismissed,
        ],
      ],
      mayBreak: ({ isStuckEarly }) => !!isStuckEarly,
    },
  "#127 a subscriber that closes while it is told of `dismissing` asks twice": {
    law: "asked",
    shows: [
      twice({ do: "dismiss", of: 0, by: "layer" }),
      twice({ do: "dismissAll", stack: 0 }),
    ],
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
  },
};

const { LAWS_RUNS, LAWS_HISTORY, LAWS_SEED } = process.env;

/** Plays a short history, where an action only says what matters about it. */
const playShort = (actions: object[], setup?: Partial<Setup>) =>
  play(
    { one: "block", two: "block", gc: false, ...setup },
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

async function check(history: History) {
  const facts = await play(history.setup, history.actions);
  const found = judge(facts);
  const isExcused = (b: Broken) =>
    Object.values(TICKETS).some((t) => t.mayBreak?.(b));
  // `LAWS_HISTORY` also shows what a ticket excuses, when there is nothing else.
  const broken =
    found.find((b) => !isExcused(b)) ?? (LAWS_HISTORY ? found[0] : undefined);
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

  for (const [name, ticket] of Object.entries(TICKETS)) {
    const { law, setup, shows, mayBreak } = ticket;
    it(`${mayBreak ? `still breaks "${law}". If only some still do, the fix is half` : "holds"}: ${name}`, async () => {
      const broken = [];
      for (const actions of shows) {
        const facts = await playShort(actions, setup);
        const laws = judge(facts).map((b) => b.law);
        broken.push(mayBreak ? laws.includes(law) : laws.join());
      }
      expect(broken).toEqual(shows.map(() => (mayBreak ? true : "")));
    });
  }

  // Three in a ring are too rare for the generated histories of one run in CI.
  it("hold for blockers that close each other's layer in a ring", async () => {
    for (const size of [2, 3])
      for (const stack of [0, 1])
        for (const says of ["yes", "no"])
          for (const waits of [true, false]) {
            const ring = [...Array(size).keys()];
            const facts = await playShort(
              [
                // The last one in the same stack, or in the other one.
                ...ring.map((i) => ({
                  do: "open",
                  stack: i === size - 1 ? stack : 0,
                })),
                ...ring.map((of) =>
                  closing((of + 1) % size, { of, says, waits }),
                ),
                dismissed,
              ],
              { one: "parallel" },
            );
            expect(judge(facts)).toEqual([]);
          }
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
