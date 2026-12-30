import { LayerClient, layerOptions } from "@stainless-code/layers";
import { render } from "@testing-library/svelte";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { createLayer } from "../src/index";
import { createLayer as createLayerStore } from "../src/store";
import ToastsRunes from "./ToastsRunes.svelte";
import ToastsStore from "./ToastsStore.svelte";

const saved = layerOptions<string>({ stack: "toasts", key: ["saved"] });

/** A loop of one's own that never asks for a `call`. */
const drawers = {
  runes: [ToastsRunes, createLayer],
  stores: [ToastsStore, createLayerStore],
} as const;

const lines: string[] = [];
beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, "warn").mockImplementation((line: string) => {
    lines.push(line);
  });
});
afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
  vi.restoreAllMocks();
  lines.length = 0;
});

for (const [name, [Toasts, create]] of Object.entries(drawers)) {
  it(`no warning for a dialog that never touches its \`call\`: ${name}`, async () => {
    const client = new LayerClient();
    const { container } = render(Toasts, { client, stack: "toasts" });
    void client.open({ ...saved, payload: "Saved" });
    await vi.advanceTimersByTimeAsync(5000);
    expect(container.textContent).toContain("Saved");
    expect(lines).toEqual([]);
  });

  it(`a mistyped name gets one, although the button listens to the right stack: ${name}`, async () => {
    const client = new LayerClient();
    render(Toasts, { client, stack: "toast" });
    void create(saved, client).open("Saved");
    await vi.advanceTimersByTimeAsync(5000);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain('Nothing shows the stack "toasts"');
  });
}
