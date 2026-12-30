import Alpine from "alpinejs";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";

import layers, {
  createLayer,
  LayerClient,
  layerOptions,
  setLayerClient,
  useStack,
} from "../src/index";
import { __resetLayerClientForTests } from "../src/layer-client";

const saved = layerOptions<string>({ stack: "toasts", key: ["saved"] });

/** Everybody who draws a stack, each without a `call`. */
const drawers = {
  "x-layer-outlet": `<div x-data><template x-layer-outlet="'toasts'"><p x-text="$layer.payload"></p></template></div>`,
  layerStack: `<div x-data="layerStack('toasts')"><template x-for="s in states" :key="s.id"><p x-text="s.payload"></p></template></div>`,
  useStack: `<div x-data="ownLoop"><template x-for="s in stack.current" :key="s.id"><p x-text="s.payload"></p></template></div>`,
};

beforeAll(() => {
  Alpine.plugin(layers);
  Alpine.data("ownLoop", () => ({ stack: useStack({ stack: "toasts" }) }));
  Alpine.start();
});

const lines: string[] = [];
beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, "warn").mockImplementation((line: string) => {
    lines.push(line);
  });
});
afterEach(() => {
  document.body.innerHTML = "";
  __resetLayerClientForTests();
  vi.useRealTimers();
  vi.restoreAllMocks();
  lines.length = 0;
});

async function show(page: string) {
  __resetLayerClientForTests();
  const client = new LayerClient();
  setLayerClient(client);
  document.body.innerHTML = page;
  Alpine.initTree(document.body);
  await vi.advanceTimersByTimeAsync(0);
  return client;
}

for (const [name, page] of Object.entries(drawers))
  it(`no warning for a dialog that never touches its \`call\`: ${name}`, async () => {
    const client = await show(page);
    void client.open({ ...saved, payload: "Saved" });
    await vi.advanceTimersByTimeAsync(5000);
    expect(document.querySelector("p")?.textContent).toBe("Saved");
    expect(lines).toEqual([]);
  });

it("a mistyped outlet gets one, although the button listens to the right stack", async () => {
  const client = await show(
    `<div x-data><template x-layer-outlet="'toast'"><p></p></template></div>`,
  );
  void createLayer(saved, client).open("Saved");
  await vi.advanceTimersByTimeAsync(5000);
  expect(lines).toHaveLength(1);
  expect(lines[0]).toContain('Nothing shows the stack "toasts"');
});
