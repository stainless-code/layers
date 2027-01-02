// @vitest-environment happy-dom
import { cleanup, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, expect, test } from "vitest";

import App from "./App";

afterEach(cleanup);

test("a yes deletes the project", async () => {
  const user = userEvent.setup();
  render(<App />);

  await user.click(screen.getByRole("button", { name: "Delete project" }));
  await user.click(await screen.findByRole("button", { name: "Delete" }));

  await screen.findByText("The project is deleted.");
  expect(screen.queryByRole("dialog")).toBeNull();
});
