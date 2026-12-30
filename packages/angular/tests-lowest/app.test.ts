import "@angular/compiler";
import "zone.js";
import {
  Component,
  Directive,
  effect,
  inject,
  Input,
  signal,
  ViewContainerRef,
} from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import {
  injectLayer,
  LayerClient,
  layerOptions,
  provideLayerClient,
  renderStack,
  useStack,
} from "@stainless-code/angular-layers";
import type { LayerComponentProps } from "@stainless-code/angular-layers";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

type Props = LayerComponentProps<{ n: number }, boolean>;

@Component({
  selector: "test-dialog",
  standalone: true,
  template: `<p role="dialog">
    {{ payload.n }} of {{ states().length }}, {{ made() }}
  </p>`,
})
class Dialog {
  @Input() call!: Props["call"];
  @Input() payload!: Props["payload"];
  states = useStack({ stack: "s" });
  made = signal("");
  constructor() {
    this.made.set("made");
  }
}

@Directive({ selector: "[has-payload]", standalone: true })
class HasPayload {
  @Input() payload?: Props["payload"];
}

@Component({
  selector: "host-directive",
  standalone: true,
  hostDirectives: [{ directive: HasPayload, inputs: ["payload"] }],
  template: `<p role="dialog">{{ host.payload?.n }}</p>`,
})
class ThroughHostDirective {
  host = inject(HasPayload);
}

const options = layerOptions<{ n: number }, boolean>({
  stack: "s",
  key: ["dialog"],
  component: Dialog,
});

let app: App;

@Component({ selector: "app-root", standalone: true, template: "" })
class App {
  layer = injectLayer(options);
  wanted = signal(0);
  effectRuns = 0;
  constructor() {
    app = this;
    renderStack(inject(ViewContainerRef), "s");
    effect(() => {
      this.effectRuns++;
      const n = this.wanted();
      if (n) void this.layer.open({ n });
    });
  }
}

const settle = () => new Promise((r) => setTimeout(r, 20));
const dialogs = () =>
  [...document.querySelectorAll('[role="dialog"]')].map((d) =>
    d.textContent?.trim(),
  );

let client: LayerClient;
let errors: ReturnType<typeof vi.spyOn>;
let ref: Awaited<ReturnType<typeof bootstrapApplication>>;

beforeEach(async () => {
  errors = vi.spyOn(console, "error").mockImplementation(() => {});
  document.body.innerHTML = "<app-root></app-root>";
  client = new LayerClient();
  ref = await bootstrapApplication(App, {
    providers: [provideLayerClient(client)],
  });
  await settle();
});

afterEach(() => {
  expect(errors.mock.calls).toEqual([]);
  ref.destroy();
  expect(client.getStack("s").size).toBe(0);
  errors.mockRestore();
});

it("a layer appears, updates and closes", async () => {
  const answer = app.layer.open({ n: 1 });
  await settle();
  expect(dialogs()).toEqual(["1 of 1, made"]);
  app.layer.update({ n: 2 });
  await settle();
  expect(dialogs()).toEqual(["2 of 1, made"]);
  expect(app.layer.top()?.payload.n).toBe(2);
  await app.layer.dismiss(true);
  await settle();
  expect(await answer).toBe(true);
  expect(dialogs()).toEqual([]);
});

it("an effect of the app can open one", async () => {
  app.wanted.set(3);
  await settle();
  expect(dialogs()).toEqual(["3 of 1, made"]);
  expect(app.effectRuns).toBe(2);
});

it("an input that a host directive declares gets its value", async () => {
  client.getStack("s").open({
    key: ["host"],
    payload: { n: 4 },
    component: ThroughHostDirective,
  });
  await settle();
  expect(dialogs()).toEqual(["4"]);
  // Angular logs what neither the component nor its host directive declares.
  errors.mockClear();
});
