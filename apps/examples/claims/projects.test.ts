import { expect, test } from "vitest";

import { askFirst } from "../open-from-anywhere/react/layers";
import { removeProject } from "../open-from-anywhere/react/projects";

// #region code
test("a yes deletes the project", async () => {
  const result = removeProject("Shop");

  expect(askFirst.current?.state.payload).toEqual({
    title: "Delete Shop?",
    action: "Delete",
  });
  await askFirst.dismiss(true);

  expect(await result).toEqual(["Website"]);
});

test("a no keeps it", async () => {
  const result = removeProject("Website");
  await askFirst.dismiss(false);
  expect(await result).toEqual(["Website"]);
});
// #endregion
