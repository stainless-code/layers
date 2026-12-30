import type { LayerComponentProps } from "@stainless-code/layers";
import { LayerClient, layerOptions } from "@stainless-code/layers";
import {
  StackOutlet,
  StackProvider,
  useLayerGroup,
} from "@stainless-code/react-layers";
import type { LayerGroup } from "@stainless-code/react-layers";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { Fragment, StrictMode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  cleanup();
});

const childPending = { current: null as Promise<string> | null };

function ChildDialog({
  call,
  payload,
}: LayerComponentProps<{ label: string }, string>) {
  return (
    <div role="dialog" aria-label={payload.label}>
      <p>{payload.label}</p>
      <button type="button" onClick={() => call.end("done")}>
        Done
      </button>
    </div>
  );
}

const childOptions = layerOptions<{ label: string }, string>({
  key: ["drawer", "child"],
  component: ChildDialog,
  exitingDelay: 0,
});

function ParentDrawer({
  call,
  payload,
}: LayerComponentProps<{ title: string }, boolean>) {
  const group = useLayerGroup(call);
  return (
    <div role="dialog" aria-label={payload.title}>
      <h2>{payload.title}</h2>
      <button
        type="button"
        onClick={() => {
          childPending.current = group.open({
            ...childOptions,
            payload: { label: "Child" },
          });
        }}
      >
        Open child
      </button>
      <group.Outlet />
      <button type="button" onClick={() => call.end(false)}>
        Close
      </button>
    </div>
  );
}

const parentOptions = layerOptions<{ title: string }, boolean>({
  stack: "drawer",
  key: ["drawer", "parent"],
  component: ParentDrawer,
  exitingDelay: 0,
});

function App({ client }: { client: LayerClient }) {
  return (
    <StackProvider client={client}>
      <StackOutlet stack="drawer" />
    </StackProvider>
  );
}

describe("React adapter — useLayerGroup", () => {
  it("opens a nested layer through group.Outlet", async () => {
    const client = new LayerClient();
    render(<App client={client} />);

    void client.open({
      ...parentOptions,
      payload: { title: "Parent" },
    });

    expect(await screen.findByRole("dialog", { name: "Parent" })).toBeTruthy();

    fireEvent.click(screen.getByText("Open child"));

    expect(await screen.findByRole("dialog", { name: "Child" })).toBeTruthy();
    expect(screen.getByText("Child")).toBeTruthy();
  });

  it("auto-drains the child stack when the parent is dismissed", async () => {
    const client = new LayerClient();
    render(<App client={client} />);

    void client.open({
      ...parentOptions,
      payload: { title: "Parent" },
    });

    fireEvent.click(await screen.findByText("Open child"));
    expect(await screen.findByRole("dialog", { name: "Child" })).toBeTruthy();

    fireEvent.click(screen.getByText("Close"));

    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Child" })).toBeNull(),
    );
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Parent" })).toBeNull(),
    );
  });

  it("resolves group.open when the child layer ends", async () => {
    const client = new LayerClient();
    childPending.current = null;
    render(<App client={client} />);

    void client.open({
      ...parentOptions,
      payload: { title: "Parent" },
    });

    fireEvent.click(await screen.findByText("Open child"));
    fireEvent.click(await screen.findByText("Done"));

    await expect(childPending.current).resolves.toBe("done");
  });
});

describe("React adapter — useLayerGroup options", () => {
  it.each([
    ["plain", Fragment],
    ["StrictMode", StrictMode],
  ])("scope and gcTime take effect (%s)", async (_, Mode) => {
    const client = new LayerClient();
    let group!: LayerGroup;
    function Parent({ call }: LayerComponentProps<number>) {
      group = useLayerGroup(call, {
        scope: { strategy: "serial" },
        gcTime: 10_000,
      });
      return null;
    }
    client.open({ stack: "p", key: ["p"], payload: 0, component: Parent });
    render(
      <Mode>
        <StackProvider client={client}>
          <StackOutlet stack="p" />
        </StackProvider>
      </Mode>,
    );
    const wait = () => new Promise((r) => setTimeout(r, 20));
    await wait();
    const stack = client.getStack(group.stackId);
    const loadFn = vi.fn(() => "data");
    for (const n of [1, 2]) void group.open({ key: ["c"], payload: n, loadFn });
    await wait();
    expect(stack.getSnapshot().map((l) => l.payload)).toEqual([1]);
    expect(stack.getQueuedSnapshot().map((l) => l.payload)).toEqual([2]);

    loadFn.mockClear();
    await stack.cancelAll();
    void group.open({ key: ["c"], payload: 3, loadFn });
    expect(stack.getSnapshot()[0]?.data).toBe("data");
    expect(loadFn).not.toHaveBeenCalled();
  });
});
