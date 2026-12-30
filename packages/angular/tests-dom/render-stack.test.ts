import {
  Component,
  Directive,
  inject,
  Injector,
  input,
  Input,
  runInInjectionContext,
  ViewChild,
  ViewContainerRef,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import type { LayerComponentProps } from "@stainless-code/layers";
import { LayerClient, layerOptions } from "@stainless-code/layers";
import { describe, expect, it, vi } from "vitest";

import { provideLayerClient, renderStack } from "../src/index";

let mountCount = 0;

@Component({
  selector: "confirm-dialog",
  standalone: true,
  template: `
    <div role="dialog" [attr.aria-label]="payload.title">
      <h2>{{ payload.title }}</h2>
      <p>{{ payload.message }}</p>
      <button type="button" (click)="call.end(true)">Yes</button>
      <button type="button" (click)="call.end(false)">No</button>
    </div>
  `,
})
class ConfirmDialogComponent {
  @Input({ required: true }) call!: LayerComponentProps<
    { title: string; message: string },
    boolean
  >["call"];
  @Input({ required: true }) payload!: LayerComponentProps<
    { title: string; message: string },
    boolean
  >["payload"];
  @Input() data?: LayerComponentProps<
    { title: string; message: string },
    boolean
  >["data"];
  @Input() error?: LayerComponentProps<
    { title: string; message: string },
    boolean
  >["error"];
  @Input({ required: true }) phase!: LayerComponentProps<
    { title: string; message: string },
    boolean
  >["phase"];
  @Input({ required: true }) transition!: LayerComponentProps<
    { title: string; message: string },
    boolean
  >["transition"];
  @Input({ required: true }) actionStatus!: LayerComponentProps<
    { title: string; message: string },
    boolean
  >["actionStatus"];
  @Input({ required: true }) dismissing!: LayerComponentProps<
    { title: string; message: string },
    boolean
  >["dismissing"];
}

@Component({
  selector: "status-dialog",
  standalone: true,
  template: `
    <div role="dialog" [attr.aria-label]="payload.title">
      <span data-testid="status">{{ actionStatus }}</span>
      <button type="button" (click)="call.setRunning(true)">Run</button>
      <button type="button" (click)="call.end(true)">Confirm</button>
    </div>
  `,
})
class StatusDialogComponent {
  constructor() {
    mountCount += 1;
  }

  @Input({ required: true }) call!: LayerComponentProps<
    { title: string },
    boolean
  >["call"];
  @Input({ required: true }) payload!: LayerComponentProps<
    { title: string },
    boolean
  >["payload"];
  @Input() data?: LayerComponentProps<{ title: string }, boolean>["data"];
  @Input() error?: LayerComponentProps<{ title: string }, boolean>["error"];
  @Input({ required: true }) phase!: LayerComponentProps<
    { title: string },
    boolean
  >["phase"];
  @Input({ required: true }) transition!: LayerComponentProps<
    { title: string },
    boolean
  >["transition"];
  @Input({ required: true }) actionStatus!: LayerComponentProps<
    { title: string },
    boolean
  >["actionStatus"];
  @Input({ required: true }) dismissing!: LayerComponentProps<
    { title: string },
    boolean
  >["dismissing"];
}

const confirmOptions = layerOptions<
  { title: string; message: string },
  boolean
>({
  stack: "confirm",
  key: ["confirm", "remove-export"],
  component: ConfirmDialogComponent,
  exitingDelay: 0,
});

const statusOptions = layerOptions<{ title: string }, boolean>({
  stack: "confirm",
  key: ["confirm", "status"],
  component: StatusDialogComponent,
  exitingDelay: 0,
});

const modalOptionsNoComponent = layerOptions<{ title: string }, boolean>({
  stack: "modal",
  key: ["modal", "no-component"],
  exitingDelay: 0,
});

function createHost(stack = "confirm") {
  @Component({
    selector: "stack-host",
    standalone: true,
    template: `<ng-container #outlet></ng-container>`,
  })
  class StackHostComponent {
    @ViewChild("outlet", { read: ViewContainerRef, static: true })
    outlet!: ViewContainerRef;
    private readonly injector = inject(Injector);
    ngOnInit(): void {
      runInInjectionContext(this.injector, () =>
        renderStack(this.outlet, stack),
      );
    }
  }
  return StackHostComponent;
}

type Props = LayerComponentProps<{ title: string }, boolean>;

@Component({
  selector: "two-inputs",
  template: `<p role="dialog">{{ first }}</p>`,
})
class TwoInputs {
  @Input({ required: true }) call!: Props["call"];
  @Input({ required: true }) payload!: Props["payload"];
  first = "";
  ngOnInit(): void {
    this.first = this.payload.title;
  }
}

@Component({
  selector: "signal-inputs",
  template: `<p role="dialog">
    {{ payload().title }} {{ busy() }} {{ title() }}
  </p>`,
})
class SignalInputs {
  payload = input.required<Props["payload"]>();
  busy = input("", { alias: "actionStatus" });
  title = input("own default");
}

@Directive()
class Base {
  @Input("payload") content!: Props["payload"];
}

@Component({
  selector: "alias-input",
  template: `<p role="dialog">{{ content.title }}</p>`,
})
class InheritedAlias extends Base {}

@Component({ selector: "no-inputs", template: `<p role="dialog">Hello</p>` })
class NoInputs {}

@Directive({ selector: "[has-payload]" })
class HasPayload {
  @Input() payload?: Props["payload"];
}

@Component({
  selector: "host-directive",
  hostDirectives: [{ directive: HasPayload, inputs: ["payload"] }],
  template: `<p role="dialog">{{ host.payload?.title }}</p>`,
})
class ThroughHostDirective {
  host = inject(HasPayload);
}

describe("Angular adapter — renderStack", () => {
  it("still sets an input that a host directive declares", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const client = new LayerClient();
    TestBed.configureTestingModule({
      providers: [provideLayerClient(client)],
    });
    const fixture = TestBed.createComponent(createHost());
    fixture.detectChanges();
    const stack = client.getStack("confirm");
    const layer = stack.open({
      key: ["k"],
      payload: { title: "One" },
      component: ThroughHostDirective,
    });
    for (const title of ["One", "Two"]) {
      stack.update(layer, { title } as never);
      fixture.detectChanges();
      await fixture.whenStable();
      expect(fixture.nativeElement.textContent.trim()).toBe(title);
    }
    errors.mockRestore();
  });

  it("sets only the inputs that a component declares, and logs nothing", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    for (const [component, before, after] of [
      [TwoInputs, "One", "One"],
      [SignalInputs, "One idle own default", "Two running own default"],
      [InheritedAlias, "One", "Two"],
      [NoInputs, "Hello", "Hello"],
    ] as const) {
      const client = new LayerClient();
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [provideLayerClient(client)],
      });
      const fixture = TestBed.createComponent(createHost());
      const text = async () => {
        fixture.detectChanges();
        await fixture.whenStable();
        return fixture.nativeElement
          .querySelector('[role="dialog"]')
          ?.textContent.trim();
      };
      await text();
      const stack = client.getStack("confirm");
      const layer = stack.open({
        key: ["k"],
        payload: { title: "One" },
        component,
      });
      expect(await text()).toBe(before);
      stack.update(layer, { title: "Two" } as never);
      stack.setRunning(layer, true);
      expect(await text()).toBe(after);
      await stack.dismiss(layer, undefined);
      expect(await text()).toBeUndefined();
    }
    expect(errors.mock.calls).toEqual([]);
    errors.mockRestore();
  });

  it("renders on open and removes on close", async () => {
    const client = new LayerClient();
    const Host = createHost();

    TestBed.configureTestingModule({
      providers: [provideLayerClient(client)],
    });

    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();

    const pending = client.open({
      ...confirmOptions,
      payload: { title: "Remove export", message: "Are you sure?" },
    });

    fixture.detectChanges();
    await fixture.whenStable();

    const dialog = fixture.nativeElement.querySelector('[role="dialog"]');
    expect(dialog).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain("Are you sure?");

    const yesBtn = fixture.nativeElement.querySelector(
      "button",
    ) as HTMLButtonElement;
    yesBtn.click();
    await expect(pending).resolves.toBe(true);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
  });

  it("does not remount the layer component when state changes", async () => {
    mountCount = 0;
    const client = new LayerClient();
    const Host = createHost();

    TestBed.configureTestingModule({
      providers: [provideLayerClient(client)],
    });

    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();

    void client.open({
      ...statusOptions,
      payload: { title: "Status modal" },
    });

    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeTruthy();
    expect(mountCount).toBe(1);
    expect(
      fixture.nativeElement.querySelector('[data-testid="status"]')
        ?.textContent,
    ).toBe("idle");

    const runBtn = Array.from(
      fixture.nativeElement.querySelectorAll("button"),
    ).find(
      (b: HTMLButtonElement) => b.textContent === "Run",
    ) as HTMLButtonElement;
    runBtn.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(mountCount).toBe(1);
    expect(
      fixture.nativeElement.querySelector('[data-testid="status"]')
        ?.textContent,
    ).toBe("running");
  });

  it("renderStack dev-warns on missing component", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const client = new LayerClient();
    const Host = createHost("modal");

    TestBed.configureTestingModule({
      providers: [provideLayerClient(client)],
    });

    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();

    void client.open({
      ...modalOptionsNoComponent,
      payload: { title: "No component" },
    });

    fixture.detectChanges();
    await fixture.whenStable();

    const warnMessage = warnSpy.mock.calls.find(([msg]) =>
      String(msg).includes("[layers/angular]"),
    );
    expect(warnMessage).toBeTruthy();
    expect(String(warnMessage?.[0])).toContain("No component for layer");
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
    expect(fixture.nativeElement.querySelector("button")).toBeNull();

    warnSpy.mockRestore();
  });
});
