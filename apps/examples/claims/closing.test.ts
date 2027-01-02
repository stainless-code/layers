/** What the pages say about closing: who is asked, who hears what, and what stays. */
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
const question = { title: "Delete it?" };
const wait = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));
const errorOf = (answer: Promise<unknown>) =>
  answer.then(
    () => undefined,
    (error: unknown) => error,
  );
const serial = () =>
  new LayerClient({
    defaultStackOptions: { default: { scope: { strategy: "serial" } } },
  });

describe("a blocker", () => {
  const open = () => {
    const client = new LayerClient();
    const dialog = createLayer(ask, client);
    const answer = dialog.open(question);
    const blocker = vi.fn(() => false);
    dialog.current!.addBlocker(blocker);
    return { client, dialog, answer, blocker };
  };

  test("is asked by dismiss and dismissAll", async () => {
    const { client, dialog, blocker } = open();
    expect(await dialog.dismiss(true)).toBe(false);
    await client.dismissAll("default", true);
    expect(blocker).toHaveBeenCalledTimes(2);
    expect(client.getStack().getSnapshot()).toHaveLength(1);
  });

  test("isn't asked with force", async () => {
    const { dialog, answer, blocker } = open();
    await dialog.dismiss(true, { force: true });
    expect(await answer).toBe(true);
    expect(blocker).not.toHaveBeenCalled();
  });

  test("isn't asked by cancelAll", async () => {
    const { client, answer, blocker } = open();
    const error = errorOf(answer);
    client.cancelAll();
    expect(isLayerCancelledError(await error)).toBe(true);
    expect(blocker).not.toHaveBeenCalled();
  });

  test("isn't asked when the dialog around it closes", async () => {
    const client = new LayerClient();
    const outer = createLayer(ask, client);
    void outer.open(question);
    const group = createLayerGroup(client, {
      stackId: "default",
      layerId: outer.current!.id,
    } as LayerCallContext<unknown, unknown>);
    const error = errorOf(group.open({ key: ["inner"] }));
    const blocker = vi.fn(() => false);
    client.getStack(group.stackId).addBlocker(blocker);

    await outer.dismiss(true);
    expect(await error).toMatchObject({ reason: "parentDismiss" });
    expect(blocker).not.toHaveBeenCalled();
  });

  test("of a stack isn't asked for what dismissAll finds in line", async () => {
    const client = serial();
    const dialog = createLayer(ask, client);
    const blocker = vi.fn(() => false);
    client.getStack().addBlocker(blocker);
    void dialog.open(question);
    const waiting = dialog.open(question);
    await client.dismissAll("default", true);
    expect(await waiting).toBe(true);
    expect(blocker).toHaveBeenCalledTimes(1);
  });
});

describe("close everything", () => {
  test("means one stack, the one named default without a name", async () => {
    const client = new LayerClient();
    const toast = createLayer({ ...ask, stack: "toasts" }, client);
    const answer = errorOf(toast.open(question));
    await client.dismissAll();
    client.cancelAll();
    expect(client.getStack("toasts").getSnapshot()).toHaveLength(1);

    for (const stack of client.getStackIds()) client.cancelAll(stack);
    expect(isLayerCancelledError(await answer)).toBe(true);
  });

  test("dismissAll without an answer gives undefined", async () => {
    const client = new LayerClient();
    const answer = createLayer(ask, client).open(question);
    await client.dismissAll();
    expect(await answer).toBeUndefined();
  });

  test("who hears the answer can open again", async () => {
    const client = new LayerClient();
    const dialog = createLayer(ask, client);
    void dialog.open(question).then(() => dialog.open(question));
    await client.dismissAll("default", true);
    await wait();
    expect(client.getStack().getSnapshot()).toHaveLength(1);
  });
});

describe("a change", () => {
  test("is one notice for open and update, and up to three for closing", async () => {
    const client = new LayerClient();
    const dialog = createLayer(ask, client);
    const heard = vi.fn();
    client.getStack().subscribe(heard);
    void dialog.open(question);
    expect(heard).toHaveBeenCalledTimes(1);
    dialog.update({ title: "Really?" });
    expect(heard).toHaveBeenCalledTimes(2);
    heard.mockClear();
    await dialog.dismiss(true);
    expect(heard.mock.calls.length).toBeGreaterThan(1);
    expect(heard.mock.calls.length).toBeLessThanOrEqual(3);
  });

  test("from the handle comes too late after the answer", async () => {
    const client = new LayerClient();
    const dialog = createLayer({ ...ask, exitingDelay: 50 }, client);
    void dialog.open(question);
    await dialog.dismiss(true);
    dialog.update({ title: "Late" });
    expect(client.getStack().getSnapshot()[0]?.payload).toEqual(question);
  });
});

test("dismiss reaches a waiting layer only by its id", async () => {
  const client = serial();
  void client.open({ key: ["other"] });
  const dialog = createLayer(ask, client);
  const answer = dialog.open(question);
  expect(await dialog.dismiss(false)).toBe(false);

  const [{ id } = { id: "" }] = client.getStack().getQueuedSnapshot();
  expect(await dialog.dismiss(false, { id })).toBe(true);
  expect(await answer).toBe(false);
});

test("data is kept once the layer has left the page, not before", async () => {
  const client = new LayerClient({
    defaultStackOptions: { default: { gcTime: 60_000 } },
  });
  const loadFn = vi.fn(async () => "data");
  const dialog = createLayer(
    layerOptions<undefined, void, Error, string>({
      key: ["person"],
      loadFn,
      exitingDelay: 30,
    }),
    client,
  );
  void dialog.open();
  await vi.waitFor(() => expect(dialog.current?.state.data).toBe("data"));
  await dialog.dismiss();
  void dialog.open();
  expect(loadFn).toHaveBeenCalledTimes(2);

  await vi.waitFor(() => expect(dialog.current?.state.data).toBe("data"));
  await dialog.dismiss();
  await vi.waitFor(() =>
    expect(client.getStack().getSnapshot()).toHaveLength(0),
  );
  void dialog.open();
  expect(loadFn).toHaveBeenCalledTimes(2);
});
