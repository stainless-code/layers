import { afterEach, beforeEach, expect, jest, test } from "bun:test";

import { BEGUN, createCues, LEAVE, settled, SHOWN, CUES } from "./cues";
import type { Cues } from "./cues";

let cues: Cues;
let changes = 0;
const is = () => cues.states.map((state) => state.is);
const rest = async (): Promise<void> => {
  for (let turn = 0; turn < 20; turn++) await Promise.resolve();
};
const wait = async (time: number): Promise<void> => {
  jest.advanceTimersByTime(time);
  await rest();
};

beforeEach(() => {
  jest.useFakeTimers();
  changes = 0;
  cues = createCues(() => (changes += 1));
});
afterEach(() => {
  cues.end();
  jest.useRealTimers();
});

test("three are open and one waits for its turn", () => {
  expect(is()).toEqual(["open", "open", "open", "in line"]);
  expect(cues.seen).toEqual({
    open: ["saved", "remove", "upload"],
    inLine: ["login"],
  });
});

test("nothing closes or changes before the clocks are started", async () => {
  await wait(60_000);
  expect(is()).toEqual(["open", "open", "open", "in line"]);
  expect(cues.states[2]!.percent).toBe(BEGUN);
});

test("one goes by itself, and the others don't notice", async () => {
  cues.go();
  await wait(SHOWN);
  expect(is()).toEqual(["leaving", "open", "open", "in line"]);
  await wait(LEAVE);
  expect(is()).toEqual(["closed", "open", "open", "in line"]);
});

test("the answer goes back to its line, and then the next one comes", async () => {
  cues.answer(true);
  await rest();
  expect(cues.states[1]!.got).toEqual({ value: true });
  expect(is()[3]).toBe("in line");
  await wait(LEAVE);
  expect(is()).toEqual(["open", "closed", "open", "open"]);
  cues.answer(true);
  await rest();
  expect(cues.states[3]!.got).toEqual({ value: "Ada" });
  expect(cues.states[1]!.got).toEqual({ value: true });
});

test("a no is an answer, too", async () => {
  cues.answer(false);
  await rest();
  await wait(LEAVE);
  expect(cues.states[1]!.got).toEqual({ value: false });
  cues.answer(false);
  await rest();
  expect(cues.states[3]!.got).toEqual({ value: undefined });
});

test("the upload changes while it is open, and closes after the end", async () => {
  cues.go();
  for (let turn = 0; turn < 100 - BEGUN; turn++) await wait(170);
  expect(cues.states[2]!).toMatchObject({ is: "open", percent: 100 });
  await wait(1600);
  await wait(LEAVE);
  expect(is()[2]).toBe("closed");
});

test("a line runs again once its layer is closed, and not before", async () => {
  cues.run(1);
  expect(cues.seen.open.filter((name) => name === "remove")).toHaveLength(1);
  cues.answer(true);
  await wait(LEAVE);
  cues.run(1);
  // Now it is the other one that waits.
  expect(is()[1]).toBe("in line");
  expect(cues.states[1]!.got).toBeUndefined();
  cues.stopUpload();
  await wait(LEAVE);
  cues.run(2);
  expect(cues.states[2]!).toMatchObject({ is: "open", percent: 0 });
});

test("nothing is told after the end", async () => {
  cues.go();
  cues.end();
  const before = changes;
  await wait(60_000);
  expect(changes).toBe(before);
});

test("the line shows what it got", () => {
  expect(settled(CUES[1]!, true)).toEqual(["const ok = ", "true"]);
  expect(settled(CUES[3]!, "Ada")).toEqual(["const user = ", '"Ada"']);
});
