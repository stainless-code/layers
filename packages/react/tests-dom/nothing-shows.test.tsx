import type { LayerComponentProps } from "@stainless-code/react-layers";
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
} from "@stainless-code/react-layers";
import { act, cleanup, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const confirm = layerOptions({
  stack: "confirm",
  key: ["confirm"],
  component: ({ call }: LayerComponentProps<void, boolean>) => (
    <button onClick={() => void call.end(true)}>Yes</button>
  ),
});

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

function Remove() {
  const handle = useLayer(confirm);
  return <button onClick={() => void handle.open()}>Remove</button>;
}

describe("a stack that nothing shows", () => {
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
    lines.length = 0;
  });

  async function show(children: ReactNode) {
    const client = new LayerClient();
    const ui = (more?: ReactNode) => (
      <StrictMode>
        <StackProvider client={client}>
          <Remove />
          {children}
          {more}
        </StackProvider>
      </StrictMode>
    );
    const view = render(ui());
    await act(async () => screen.getByText("Remove").click());
    return { later: (more: ReactNode) => view.rerender(ui(more)) };
  }
  const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

  it("names a mistyped outlet, although the button listens to the right stack", async () => {
    await show(<StackOutlet stack="confrim" />);
    await wait(5000);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain('Nothing shows the stack "confirm"');
    expect(lines[0]).toContain('the layer ["confirm"]');
    expect(lines[0]).toContain('Other stacks in use: "confrim".');
  });

  it("is silent with an outlet, an app host, and an outlet that comes later", async () => {
    await show(<StackOutlet stack="confirm" />);
    await wait(5000);
    cleanup();

    const { AppHost } = createStackHook({ stack: "confirm" });
    await show(<AppHost />);
    await wait(5000);
    cleanup();

    const { later } = await show(null);
    await wait(500);
    later(<StackOutlet stack="confirm" />);
    await wait(5000);
    expect(screen.getByText("Yes")).toBeTruthy();
    expect(lines).toEqual([]);
  });

  for (const [name, Drawer] of Object.entries(drawers))
    it(`is silent for a dialog that never touches its \`call\`: ${name}`, async () => {
      const client = new LayerClient();
      render(
        <StackProvider client={client}>
          <Drawer />
        </StackProvider>,
      );
      await act(async () => void client.open({ ...saved, payload: "Saved" }));
      await wait(5000);
      expect(screen.getByText("Saved")).toBeTruthy();
      expect(lines).toEqual([]);
    });
});
