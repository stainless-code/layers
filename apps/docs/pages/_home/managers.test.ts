import { expect, test } from "bun:test";

import { PACKAGE_MANAGERS } from "blume/markdown";

import { MANAGERS } from "./managers";

test("the package managers are the ones of the tabs in the docs", () => {
  expect([...MANAGERS]).toEqual([...PACKAGE_MANAGERS]);
});
