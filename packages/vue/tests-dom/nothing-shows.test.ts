import { LayerClient, layerOptions } from "@stainless-code/layers";
import type { LayerComponentProps, LayerState } from "@stainless-code/layers";
import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { defineComponent, h } from "vue";

import {
  createStackHook,
  provideLayerClient,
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
  component: (props: LayerComponentProps<string>) => h("p", props.payload),
});
const texts = (states: readonly LayerState[]) =>
  states.map((s) => h("p", { key: s.id }, String(s.payload)));

/** Everybody who draws a stack, each without a `call`. */
const drawers = {
  StackOutlet: () => h(StackOutlet, { stack: "toasts" }),
  AppHost: createStackHook({ stack: "toasts" }).AppHost,
  useStack: defineComponent({
    setup() {
      const states = useStack({ stack: "toasts" });
      return () => texts(states.value);
    },
  }),
  useStackHandles: defineComponent({
    setup() {
      const { states } = useStackHandles("toasts");
      return () => texts(states.value);
    },
  }),
  StackSubscribe: () =>
    h(
      StackSubscribe,
      { stack: "toasts", selector: (states: LayerState[]) => states },
      { default: ({ value }: { value: unknown }) => texts(value as never) },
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
  document.body.innerHTML = "";
  vi.useRealTimers();
  vi.restoreAllMocks();
  lines.length = 0;
});

for (const [name, Drawer] of Object.entries(drawers))
  it(`no warning for a dialog that never touches its \`call\`: ${name}`, async () => {
    const client = new LayerClient();
    const page = mount(
      defineComponent({
        setup() {
          provideLayerClient(client);
          return () => h(Drawer as never);
        },
      }),
    );
    void client.open({ ...saved, payload: "Saved" });
    await vi.advanceTimersByTimeAsync(5000);
    expect(page.text()).toContain("Saved");
    expect(lines).toEqual([]);
    page.unmount();
  });

it("a mistyped outlet gets one, although the button listens to the right stack", async () => {
  const Save = defineComponent({
    setup() {
      const handle = useLayer(saved);
      return () => h("button", { onClick: () => void handle.open("Saved") });
    },
  });
  const page = mount(
    defineComponent({
      setup() {
        provideLayerClient(new LayerClient());
        return () => [h(Save), h(StackOutlet, { stack: "toast" })];
      },
    }),
  );
  await page.get("button").trigger("click");
  await vi.advanceTimersByTimeAsync(5000);
  expect(lines).toHaveLength(1);
  expect(lines[0]).toContain('Nothing shows the stack "toasts"');
});
