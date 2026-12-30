import { LayerClient } from "@stainless-code/layers";
import type { LayerOptions } from "@stainless-code/layers";
import { LayerClient as PublishedLayerClient } from "layers-0.2.5";
import { describe, expect, it, vi } from "vitest";

export interface AppLayerCase {
  client: LayerClient;
  options: LayerOptions<number, string>;
  onResolved: (response: unknown) => void;
}
/** Shows an `AppLayer` on stack `s` of `client`, closed at first. */
export type ShowAppLayer = (props: AppLayerCase) => Promise<{
  setOpen: (open: boolean) => Promise<void>;
  unmount: () => Promise<void>;
}>;

const wait = () => new Promise((r) => setTimeout(r, 10));

/** What an app sees of an `AppLayer`, also if its client comes from another core. */
export function describeAppLayerCores(
  show: ShowAppLayer,
  {
    cores = ["0.2.5", "current"] as Array<"0.2.5" | "current">,
    /** What `cancelAll()` leaves unhandled, by name. */
    afterCancelAll = [] as string[],
  } = {},
): void {
  describe.each(cores)("AppLayer with a client of core %s", (core) => {
    async function setup(options: Partial<LayerOptions<number, string>> = {}) {
      const client =
        core === "current"
          ? new LayerClient()
          : (new PublishedLayerClient() as unknown as LayerClient);
      const stack = client.getStack("s");
      const onResolved = vi.fn();
      const shown = await show({
        client,
        options: { key: ["k"], ...options },
        onResolved,
      });
      const phases = () => stack.getSnapshot().map((l) => l.phase);
      const answer = async (response: string) => {
        const layer = stack.getLayer(stack.getSnapshot()[0]!.id)!;
        await stack.dismiss(layer, response as never);
        await wait();
      };
      return { ...shown, client, stack, onResolved, phases, answer };
    }

    /** Runs `run`, and returns the rejections that nobody handled. */
    async function unhandled(run: () => Promise<void>): Promise<unknown[]> {
      const seen: unknown[] = [];
      const collect = (reason: unknown) => void seen.push(reason);
      const parked = process.listeners("unhandledRejection");
      process.removeAllListeners("unhandledRejection");
      process.on("unhandledRejection", collect);
      await run();
      await wait();
      process.off("unhandledRejection", collect);
      for (const listener of parked) process.on("unhandledRejection", listener);
      return seen;
    }

    it("opens, hears the answer once, and opens again", async () => {
      const t = await setup();
      await t.setOpen(true);
      expect(t.phases()).toEqual(["active"]);
      await t.answer("yes");
      expect(t.phases()).toEqual([]);
      expect(t.onResolved.mock.calls).toEqual([["yes"]]);
      await t.setOpen(false);
      await t.setOpen(true);
      expect(t.phases()).toEqual(["active"]);
      await t.unmount();
      expect(t.phases()).toEqual([]);
    });

    it("closes with open={false}", async () => {
      const t = await setup();
      await t.setOpen(true);
      await t.setOpen(false);
      expect(t.phases()).toEqual([]);
      await t.unmount();
    });

    it("a failed load is reported once, closes, and opens again", async () => {
      const error = new Error("load");
      const loadFn = vi.fn(() => Promise.resolve(1));
      loadFn.mockRejectedValueOnce(error);
      const t = await setup({ loadFn });
      expect(await unhandled(() => t.setOpen(true))).toEqual([error]);
      expect(t.phases()).toEqual(["error"]);
      await t.setOpen(false);
      expect(t.phases()).toEqual([]);
      expect(t.onResolved).not.toHaveBeenCalled();
      await t.setOpen(true);
      expect(t.phases()).toEqual(["active"]);
      await t.unmount();
    });

    it("after a failed validation, closing asks no blocker", async () => {
      const t = await setup({
        validate: () => {
          throw new Error("invalid");
        },
      });
      const blocker = vi.fn(() => true);
      t.stack.addBlocker(blocker);
      const errors = await unhandled(() => t.setOpen(true));
      expect(errors.map((e) => (e as Error).name)).toEqual([
        "PayloadValidationError",
      ]);
      await t.setOpen(false);
      expect(blocker).not.toHaveBeenCalled();
      await t.unmount();
    });

    it("a blocker keeps the layer, until it lets it go", async () => {
      const t = await setup();
      let allow = false;
      t.stack.addBlocker(() => allow);
      await t.setOpen(true);
      await t.setOpen(false);
      expect(t.phases()).toEqual(["active"]);
      allow = true;
      await t.answer("late");
      expect(t.phases()).toEqual([]);
      await t.unmount();
    });

    it("cancelAll closes the layer, and it opens again", async () => {
      const t = await setup();
      await t.setOpen(true);
      const errors = await unhandled(() => t.stack.cancelAll());
      expect(errors.map((e) => (e as Error).name)).toEqual(afterCancelAll);
      expect(t.phases()).toEqual([]);
      expect(t.onResolved).not.toHaveBeenCalled();
      await t.setOpen(false);
      await t.setOpen(true);
      expect(t.phases()).toEqual(["active"]);
      await t.unmount();
    });
  });
}
