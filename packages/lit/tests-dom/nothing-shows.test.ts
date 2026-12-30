import { html, LitElement } from "lit";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import {
  createStackHook,
  defineStackElements,
  LayerClient,
  layerOptions,
  StackProvider,
  useLayer,
  useStack,
  useStackHandles,
} from "../src/index";
import type { LayerState, StackOutlet, StackSubscribe } from "../src/index";

defineStackElements();

/** Shows itself, and never looks at its `call`. */
class SavedToast extends LitElement {
  static properties = { payload: { attribute: false } };
  declare payload: string;
  createRenderRoot() {
    return this;
  }
  render() {
    return html`<p>${this.payload}</p>`;
  }
}
customElements.define("saved-toast", SavedToast);
const saved = layerOptions<string>({
  stack: "toasts",
  key: ["saved"],
  component: SavedToast,
});
const texts = (states: LayerState[]) =>
  html`${states.map((s) => html`<p>${s.payload}</p>`)}`;

class OwnLoop extends LitElement {
  states = useStack(this, { stack: "toasts" });
  createRenderRoot() {
    return this;
  }
  render() {
    return texts(this.states.current);
  }
}
customElements.define("own-loop", OwnLoop);
class OwnHandles extends LitElement {
  handles = useStackHandles(this, "toasts");
  createRenderRoot() {
    return this;
  }
  render() {
    return texts(this.handles.states.current);
  }
}
customElements.define("own-handles", OwnHandles);
customElements.define(
  "toast-host",
  class extends createStackHook({ stack: "toasts" }).AppHost {},
);
class SaveButton extends LitElement {
  handle = useLayer(this, saved);
}
customElements.define("save-button", SaveButton);

function outlet(stack: string) {
  const element = document.createElement("stack-outlet") as StackOutlet;
  element.stack = stack;
  return element;
}

/** Everybody who draws a stack, each without a `call`. */
const drawers: Record<string, () => HTMLElement> = {
  "stack-outlet": () => outlet("toasts"),
  "app host": () => document.createElement("toast-host"),
  useStack: () => document.createElement("own-loop"),
  useStackHandles: () => document.createElement("own-handles"),
  "stack-subscribe": () => {
    const element = document.createElement("stack-subscribe") as StackSubscribe;
    element.stack = "toasts";
    element.renderer = (states) => texts(states as LayerState[]);
    return element;
  },
};

const lines: string[] = [];
beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, "warn").mockImplementation((line: string) => {
    // Lit has some of its own.
    if (line.startsWith("[layers]")) lines.push(line);
  });
});
afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
  vi.restoreAllMocks();
  lines.length = 0;
});

function show(client: LayerClient, ...children: HTMLElement[]) {
  const provider = document.createElement("stack-provider") as StackProvider;
  provider.client = client;
  provider.append(...children);
  document.body.append(provider);
}

for (const [name, draw] of Object.entries(drawers))
  it(`no warning for a dialog that never touches its \`call\`: ${name}`, async () => {
    const client = new LayerClient();
    const element = draw();
    show(client, element);
    await vi.advanceTimersByTimeAsync(0);
    void client.open({ ...saved, payload: "Saved" });
    await vi.advanceTimersByTimeAsync(5000);
    expect((element.shadowRoot ?? element).textContent).toContain("Saved");
    expect(lines).toEqual([]);
  });

it("a mistyped outlet gets one, although the button listens to the right stack", async () => {
  const button = document.createElement("save-button") as SaveButton;
  show(new LayerClient(), button, outlet("toast"));
  await vi.advanceTimersByTimeAsync(0);
  void button.handle.open("Saved");
  await vi.advanceTimersByTimeAsync(5000);
  expect(lines).toHaveLength(1);
  expect(lines[0]).toContain('Nothing shows the stack "toasts"');
});
