import { cleanup, render, screen } from "@solidjs/testing-library";
import type { LayerComponentProps } from "@stainless-code/layers";
import { LayerClient, layerOptions } from "@stainless-code/layers";
import { For } from "solid-js";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import {
  createStackHook,
  LayerClientContext,
  StackOutlet,
  StackSubscribe,
  useLayer,
  useStack,
  useStackHandles,
} from "../src/index";

/** Shows itself, and never looks at its `call`. */
const saved = layerOptions({
  stack: "toasts",
  key: ["saved"],
  component: (props: LayerComponentProps<string>) => <p>{props.payload}</p>,
});

/** Everybody who draws a stack, each without a `call`. */
const drawers = {
  StackOutlet: () => <StackOutlet stack="toasts" />,
  AppHost: createStackHook({ stack: "toasts" }).AppHost,
  useStack: () => {
    const states = useStack({ stack: "toasts" });
    return <For each={states()}>{(s) => <p>{String(s.payload)}</p>}</For>;
  },
  useStackHandles: () => {
    const { states } = useStackHandles("toasts");
    return <For each={states()}>{(s) => <p>{String(s.payload)}</p>}</For>;
  },
  StackSubscribe: () => (
    <StackSubscribe stack="toasts" selector={(states) => states}>
      {(states) => (
        <For each={states()}>{(s) => <p>{String(s.payload)}</p>}</For>
      )}
    </StackSubscribe>
  ),
};

const lines: string[] = [];
beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, "warn").mockImplementation((line: string) => {
    lines.push(line);
  });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  lines.length = 0;
});

for (const [name, Drawer] of Object.entries(drawers))
  it(`no warning for a dialog that never touches its \`call\`: ${name}`, () => {
    const client = new LayerClient();
    render(() => (
      <LayerClientContext.Provider value={client}>
        <Drawer />
      </LayerClientContext.Provider>
    ));
    void client.open({ ...saved, payload: "Saved" });
    vi.advanceTimersByTime(5000);
    expect(screen.getByText("Saved")).toBeTruthy();
    expect(lines).toEqual([]);
  });

it("a mistyped outlet gets one, although the button listens to the right stack", () => {
  function Save() {
    const handle = useLayer(saved);
    return <button onClick={() => void handle.open("Saved")}>Save</button>;
  }
  render(() => (
    <LayerClientContext.Provider value={new LayerClient()}>
      <Save />
      <StackOutlet stack="toast" />
    </LayerClientContext.Provider>
  ));
  screen.getByText("Save").click();
  vi.advanceTimersByTime(5000);
  expect(lines).toHaveLength(1);
  expect(lines[0]).toContain('Nothing shows the stack "toasts"');
});
