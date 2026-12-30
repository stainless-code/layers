/** What /concepts/life-of-a-layer and the guides around it say about time and order. */
import {
  createLayer,
  createLayerGroup,
  isLayerCancelledError,
  LayerClient,
  layerOptions,
} from "@stainless-code/layers";
import type { LayerCallContext } from "@stainless-code/layers";
import { describe, expect, test, vi } from "vitest";

const ask = layerOptions<{ title: string }, boolean>({ key: ["ask"] });

/** What a listener hears of phase and transition. */
function heard(client: LayerClient, stack?: string) {
  const states: string[] = [];
  client.getStack(stack).subscribe(() => {
    const [state] = client.getStack(stack).getSnapshot();
    const next = state ? `${state.phase} ${state.transition}` : "gone";
    if (states.at(-1) !== next) states.push(next);
  });
  return states;
}

describe("the life of a layer", () => {
  test("without exitingDelay, a listener still hears once that it leaves", async () => {
    const client = new LayerClient();
    const states = heard(client);
    const dialog = createLayer(ask, client);
    const answer = dialog.open({ title: "Delete it?" });
    await dialog.dismiss(true);
    expect(await answer).toBe(true);
    expect(states).toEqual(["active settled", "dismissed exiting", "gone"]);
  });

  test("a failed load can still be entering", async () => {
    const client = new LayerClient();
    const dialog = createLayer(
      layerOptions<{ title: string }, boolean>({
        key: ["ask"],
        enteringDelay: 10_000,
        loadFn: () => Promise.reject(new Error("offline")),
      }),
      client,
    );
    await expect(dialog.open({ title: "" })).rejects.toThrow("offline");
    const [state] = client.getStack().getSnapshot();
    expect(state).toMatchObject({ phase: "error", transition: "entering" });
  });

  test("a cancelled layer goes at once, without an answer", async () => {
    const client = new LayerClient();
    const states = heard(client);
    const dialog = createLayer({ ...ask, exitingDelay: 10 }, client);
    const error = dialog.open({ title: "" }).catch((reason: unknown) => reason);
    client.cancelAll();
    expect(isLayerCancelledError(await error)).toBe(true);
    expect(states).toEqual(["active settled", "gone"]);
  });

  test("in line, first come is first served", async () => {
    const client = new LayerClient({
      defaultStackOptions: { default: { scope: { strategy: "serial" } } },
    });
    const dialog = createLayer(ask, client);
    const order: string[] = [];
    for (const title of ["one", "two", "three"]) {
      void dialog.open({ title }).then(() => order.push(title));
    }
    for (let left = 3; left > 0; left -= 1) await dialog.dismiss(true);
    expect(order).toEqual(["one", "two", "three"]);
  });

  test("late in a group, nobody answers", async () => {
    const client = new LayerClient();
    const outer = createLayer(ask, client);
    void outer.open({ title: "outer" });
    const { id } = outer.current!;
    const group = createLayerGroup(client, {
      stackId: "default",
      layerId: id,
    } as LayerCallContext<unknown, unknown>);
    await outer.dismiss(true);
    const heardOfIt = vi.fn();
    void group.open({ key: ["inner"] }).then(heardOfIt, heardOfIt);
    await new Promise((resolve) => setTimeout(resolve, 20));
    // It should reject: https://github.com/stainless-code/layers/issues/126
    expect(heardOfIt).not.toHaveBeenCalled();
  });
});
