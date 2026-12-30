import {
  Component,
  inject,
  Injector,
  Input,
  runInInjectionContext,
  ViewChild,
  ViewContainerRef,
} from "@angular/core";
import type { Signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { LayerClient, layerOptions } from "@stainless-code/layers";
import type { LayerState } from "@stainless-code/layers";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import {
  createStackHook,
  injectLayer,
  injectStack,
  provideLayerClient,
  renderStack,
  useStackHandles,
} from "../src/index";

/** Shows itself, and never looks at its `call`. */
@Component({ selector: "saved-toast", template: `<p>{{ payload }}</p>` })
class SavedToast {
  @Input({ required: true }) payload!: string;
}
const saved = layerOptions<string>({
  stack: "toasts",
  key: ["saved"],
  component: SavedToast,
});

@Component({
  selector: "toast-host",
  template: `<ng-container #outlet></ng-container>
    @for (s of states?.(); track s.id) {
      <p>{{ s.payload }}</p>
    }`,
})
class Host {
  @ViewChild("outlet", { read: ViewContainerRef, static: true })
  outlet!: ViewContainerRef;
  injector = inject(Injector);
  states?: Signal<LayerState[]>;
}

/** Everybody who draws a stack, each without a `call`. */
const drawers: Record<string, (host: Host) => void> = {
  renderStack: (host) => void renderStack(host.outlet, "toasts"),
  renderInto: (host) =>
    void createStackHook({ stack: "toasts" }).renderInto(host.outlet),
  injectStack: (host) => (host.states = injectStack({ stack: "toasts" })),
  useStackHandles: (host) => (host.states = useStackHandles("toasts").states),
};

const lines: string[] = [];
beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, "warn").mockImplementation((line: string) => {
    lines.push(line);
  });
});
afterEach(() => {
  TestBed.resetTestingModule();
  vi.useRealTimers();
  vi.restoreAllMocks();
  lines.length = 0;
});

function setup(draw: (host: Host) => void) {
  const client = new LayerClient();
  TestBed.configureTestingModule({ providers: [provideLayerClient(client)] });
  const page = TestBed.createComponent(Host);
  const host = page.componentInstance;
  runInInjectionContext(host.injector, () => draw(host));
  page.detectChanges();
  const wait = async () => {
    page.detectChanges();
    await vi.advanceTimersByTimeAsync(5000);
    page.detectChanges();
  };
  return { client, page, wait };
}

for (const [name, draw] of Object.entries(drawers))
  it(`no warning for a dialog that never touches its \`call\`: ${name}`, async () => {
    const { client, page, wait } = setup(draw);
    void client.open({ ...saved, payload: "Saved" });
    await wait();
    expect(page.nativeElement.textContent).toContain("Saved");
    expect(lines).toEqual([]);
  });

it("a mistyped outlet gets one, although the button listens to the right stack", async () => {
  let save!: () => void;
  const { wait } = setup((host) => {
    const handle = injectLayer(saved);
    save = () => void handle.open("Saved");
    renderStack(host.outlet, "toast");
  });
  save();
  await wait();
  expect(lines).toHaveLength(1);
  expect(lines[0]).toContain('Nothing shows the stack "toasts"');
});
