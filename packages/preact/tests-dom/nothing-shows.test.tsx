import type { LayerComponentProps } from "@stainless-code/preact-layers";
import {
  createStackHook,
  LayerClient,
  layerOptions,
  StackOutlet,
  StackProvider,
  StackSubscribe,
  useLayer,
  useStack,
  useStackHandles,
} from "@stainless-code/preact-layers";
import { act, cleanup, render, screen } from "@testing-library/preact";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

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
  useStack: () => (
    <>
      {useStack({ stack: "toasts" }).map((s) => (
        <p key={s.id}>{String(s.payload)}</p>
      ))}
    </>
  ),
  useStackHandles: () => (
    <>
      {useStackHandles("toasts").states.map((s) => (
        <p key={s.id}>{String(s.payload)}</p>
      ))}
    </>
  ),
  StackSubscribe: () => (
    <StackSubscribe stack="toasts" selector={(states) => states}>
      {(states) => states.map((s) => <p key={s.id}>{String(s.payload)}</p>)}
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
const wait = () => act(() => void vi.advanceTimersByTime(5000));

for (const [name, Drawer] of Object.entries(drawers))
  it(`no warning for a dialog that never touches its \`call\`: ${name}`, async () => {
    const client = new LayerClient();
    render(
      <StackProvider client={client}>
        <Drawer />
      </StackProvider>,
    );
    await act(() => void client.open({ ...saved, payload: "Saved" }));
    await wait();
    expect(screen.getByText("Saved")).toBeTruthy();
    expect(lines).toEqual([]);
  });

it("a mistyped outlet gets one, although the button listens to the right stack", async () => {
  function Save() {
    const handle = useLayer(saved);
    return <button onClick={() => void handle.open("Saved")}>Save</button>;
  }
  render(
    <StackProvider client={new LayerClient()}>
      <Save />
      <StackOutlet stack="toast" />
    </StackProvider>,
  );
  await act(() => screen.getByText("Save").click());
  await wait();
  expect(lines).toHaveLength(1);
  expect(lines[0]).toContain('Nothing shows the stack "toasts"');
});
