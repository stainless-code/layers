import { expect, test } from "bun:test";

import { createDemo } from "./demo";
import { scenes } from "./scenes";
const S = (id: string) => scenes.find((s) => s.id === id)!;
const t = (ms: number) => new Promise((r) => setTimeout(r, ms));
test("several", async () => {
  const d = createDemo(S("several"), () => {});
  d.run(0);
  d.run(1);
  d.run(2);
  expect(d.cards.length).toBe(3);
  d.answer(d.cards[1]!.id, true);
  await t(300);
  expect(d.lines).toEqual([
    { is: "waiting" },
    { is: "answered", value: true },
    { is: "waiting" },
  ]);
  d.stop();
  await t(5);
  expect(d.lines[0]).toEqual({ is: "cancelled" });
});
test("line", async () => {
  const d = createDemo(S("in-line"), () => {});
  d.run(0);
  d.run(1);
  d.run(2);
  expect(d.lines.map((l) => l.is)).toEqual(["waiting", "queued", "queued"]);
  d.answer(d.cards[0]!.id, true);
  await t(320);
  expect(d.lines.map((l) => l.is)).toEqual(["answered", "waiting", "queued"]);
});
test("unsaved", async () => {
  const d = createDemo(S("unsaved"), () => {});
  d.run(0);
  const id = d.cards[0]!.id;
  d.change(id);
  d.answer(id, undefined, "x");
  await t(10);
  expect(d.cards.length).toBe(2);
  expect(d.lines[1]!.is).toBe("waiting");
  d.answer(d.cards[1]!.id, false);
  await t(300);
  expect(d.cards.length).toBe(1);
  d.answer(id, undefined);
  await t(300);
  expect(d.cards.length).toBe(2);
  d.answer(d.cards[1]!.id, true);
  await t(600);
  expect(d.lines[0]).toEqual({ is: "answered", value: undefined });
  d.run(0);
  const j = d.cards.at(-1)!.id;
  d.change(j);
  d.answer(j, "", "Ada");
  await t(300);
  expect(d.lines[0]).toEqual({ is: "answered", value: "Ada" });
});
test("inside", async () => {
  const d = createDemo(S("inside"), () => {});
  d.run(0);
  const c = d.cards[0]!;
  d.answer(c.id, c.ask.inside);
  await t(5);
  expect(d.cards.length).toBe(2);
  d.answer(d.cards[1]!.id, "editor");
  await t(300);
  expect(d.cards[0]!.text).toBe("Role: editor");
  d.answer(c.id, c.ask.inside);
  await t(5);
  d.answer(c.id, false);
  await t(300);
  expect(d.lines).toEqual([
    { is: "answered", value: false },
    { is: "cancelled" },
  ]);
});
test("loads", async () => {
  const d = createDemo(S("loads"), () => {});
  d.run(0);
  expect(d.cards[0]!.isLoading).toBe(true);
  await t(1600);
  expect(d.cards[0]!.text).toContain("12 projects");
});
