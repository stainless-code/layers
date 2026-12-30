import { expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { userEvent } from "vitest/browser";

import App from "./App";

test("Escape keeps the project", async () => {
  const screen = await render(<App />);

  await screen.getByRole("button", { name: "Delete project" }).click();
  await expect.element(screen.getByRole("dialog")).toBeVisible();
  await userEvent.keyboard("{Escape}");

  await expect.element(screen.getByText("You kept the project.")).toBeVisible();
  await expect
    .element(screen.getByRole("button", { name: "Delete project" }))
    .toHaveFocus();
});
