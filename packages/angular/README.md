# @stainless-code/angular-layers

<p align="center">
  <img src="https://stainless-code.com/layers/icon.svg" alt="Layers" height="48" />
</p>

Modals are just async functions you forgot to `await`.

The Angular adapter for Layers — open any layer from anywhere and `await` a typed result. State coordination, not UI ownership: Layers owns the stack/keys/transitions/await contract; you own rendering, focus, portals, and a11y.

[![bundle size](https://deno.bundlejs.com/?q=@stainless-code/angular-layers&config=%7B%22esbuild%22%3A%7B%22external%22%3A%5B%22%40angular/core%22%2C%22%40angular/common%22%2C%22rxjs%22%5D%7D%7D&badge=detailed)](https://bundlejs.com/?q=@stainless-code/angular-layers&config=%7B%22esbuild%22%3A%7B%22external%22%3A%5B%22%40angular/core%22%2C%22%40angular/common%22%2C%22rxjs%22%5D%7D%7D)

> Experimental — the API may change between minor releases. Pin your version.

## Install

`bun add @stainless-code/angular-layers`

**Peer:** `@angular/core` (`>=17.0.0`)

## Taste

```ts
import { Component, inject, Input, ViewContainerRef } from "@angular/core";
import {
  injectLayer,
  layerOptions,
  provideLayerClient,
  renderStack,
  type LayerComponentProps,
} from "@stainless-code/angular-layers";

type Props = LayerComponentProps<{ title: string }, boolean>;

@Component({
  selector: "confirm-dialog",
  standalone: true,
  template: `
    <div role="dialog">
      <h2>{{ payload.title }}</h2>
      <button type="button" (click)="call.end(true)">Yes</button>
      <button type="button" (click)="call.end(false)">No</button>
    </div>
  `,
})
export class ConfirmDialogComponent {
  // `renderStack` sets all of them. Angular logs an error for each one that is missing.
  @Input({ required: true }) call!: Props["call"];
  @Input({ required: true }) payload!: Props["payload"];
  @Input() data: Props["data"];
  @Input() error: Props["error"];
  @Input() phase!: Props["phase"];
  @Input() transition!: Props["transition"];
  @Input() actionStatus!: Props["actionStatus"];
  @Input() dismissing!: Props["dismissing"];
}

export const confirm = layerOptions<{ title: string }, boolean>({
  stack: "confirm",
  key: ["confirm", "remove"],
  component: ConfirmDialogComponent,
});

@Component({
  selector: "remove-btn",
  standalone: true,
  template: `<button type="button" (click)="remove()">Remove</button>`,
})
export class RemoveButtonComponent {
  private readonly confirmLayer = injectLayer(confirm);

  async remove() {
    const ok = await this.confirmLayer.open({ title: "Remove?" });
    if (ok) console.log("removed");
  }
}

@Component({
  selector: "app-root",
  standalone: true,
  imports: [RemoveButtonComponent],
  providers: [provideLayerClient()],
  template: `<remove-btn />`,
})
export class AppComponent {
  constructor() {
    renderStack(inject(ViewContainerRef), "confirm");
  }
}
```

## Docs

- [Angular adapter](https://stainless-code.com/layers/adapters/angular)
- [Getting started](https://stainless-code.com/layers/guides/getting-started)
- [When to use Layers](https://stainless-code.com/layers/concepts/when-to-use)
- [Stability & versioning](https://stainless-code.com/layers/concepts/stability)
- [Full docs](https://stainless-code.com/layers)

[Source on GitHub](https://github.com/stainless-code/layers/tree/main/packages/angular)
