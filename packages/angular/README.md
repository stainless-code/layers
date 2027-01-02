# @stainless-code/angular-layers

<p align="center">
  <img src="https://stainless-code.com/layers/icon.svg" alt="Layers" height="48" />
</p>

**Open a dialog, drawer or toast from any line of your code and await the answer. For Angular 17 and newer.**

```ts
const ok = await confirm.open({ title: "Delete this project?" });
```

The dialog opens, somebody answers, and the next line has the answer. It works from a button, a store, a route or a request.

Layers keeps track of what is open, what waits, and who gets which answer. Your components draw it: with the `<dialog>` element of the browser, with your UI library, or with your own markup.

[![bundle size](https://deno.bundlejs.com/?q=@stainless-code/angular-layers&config=%7B%22esbuild%22%3A%7B%22external%22%3A%5B%22%40angular/core%22%2C%22%40angular/common%22%2C%22rxjs%22%5D%7D%7D&badge=detailed)](https://bundlejs.com/?q=@stainless-code/angular-layers&config=%7B%22esbuild%22%3A%7B%22external%22%3A%5B%22%40angular/core%22%2C%22%40angular/common%22%2C%22rxjs%22%5D%7D%7D)

## Install

```sh
npm i @stainless-code/angular-layers
```

The core comes along, so this is the only package you need.

## A confirm dialog

<!-- example: confirm-dialog/angular -->

`confirm.ts`:

```ts
import { Component, input, viewChild } from "@angular/core";
import type { AfterViewInit, ElementRef, OnDestroy } from "@angular/core";
import { layerOptions } from "@stainless-code/angular-layers";
import type { LayerCallContext } from "@stainless-code/angular-layers";

interface Question {
  title: string;
  action: string;
}

@Component({
  selector: "confirm-dialog",
  template: `
    <dialog
      #dialog
      [attr.aria-label]="payload().title"
      (cancel)="cancel($event)"
    >
      <h2>{{ payload().title }}</h2>
      <button (click)="call().end(false)">Keep it</button>
      <button (click)="call().end(true)">{{ payload().action }}</button>
    </dialog>
  `,
})
class ConfirmDialog implements AfterViewInit, OnDestroy {
  readonly call = input.required<LayerCallContext<Question, boolean>>();
  readonly payload = input.required<Question>();
  opener: HTMLElement | null = null;
  readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>("dialog");

  ngAfterViewInit() {
    this.opener = document.activeElement as HTMLElement | null;
    this.dialog().nativeElement.showModal();
  }

  ngOnDestroy() {
    this.opener?.focus();
  }

  cancel(event: Event) {
    event.preventDefault();
    void this.call().end(false);
  }
}

export const confirm = layerOptions({
  key: ["confirm"],
  component: ConfirmDialog,
});
```

`app.ts`:

```ts
import { Component, inject, signal, ViewContainerRef } from "@angular/core";
import {
  injectLayer,
  provideLayerClient,
  renderStack,
} from "@stainless-code/angular-layers";

import { confirm } from "./confirm";

@Component({
  selector: "app-root",
  providers: [provideLayerClient()],
  template: `
    <button (click)="remove()">Delete project</button>
    <p role="status">{{ status() }}</p>
  `,
})
export class App {
  readonly dialog = injectLayer(confirm);
  readonly status = signal("The project is here.");

  constructor() {
    renderStack(inject(ViewContainerRef));
  }

  async remove() {
    const ok = await this.dialog.open({
      title: "Delete this project?",
      action: "Delete",
    });
    this.status.set(ok ? "The project is deleted." : "You kept the project.");
  }
}
```

<!-- end -->

Before Angular 19, add `standalone: true` to every `@Component`. [What each file does](https://stainless-code.com/layers/frameworks/angular#what-each-file-does).

## What else it takes care of

<!-- page: start/introduction#what-else-it-takes-care-of -->

- [Three questions at once](https://stainless-code.com/layers/guides/one-at-a-time): show one, keep the others in line
- [Unsaved work](https://stainless-code.com/layers/guides/ask-before-closing): ask before Escape or a button closes the dialog
- [Data that has to load first](https://stainless-code.com/layers/guides/load-data), with an error and a second try
- [Staying open while saving](https://stainless-code.com/layers/guides/save-before-closing), and closing when it worked
- [A dialog inside a dialog](https://stainless-code.com/layers/guides/one-inside-another): when the outer one goes, the inner one goes
- [Changing what is already open](https://stainless-code.com/layers/guides/change-what-is-open), such as the progress of an upload
- [Sliding out before it goes](https://stainless-code.com/layers/guides/animate), while your code goes on
- [Closing everything](https://stainless-code.com/layers/guides/close-everything), for example at logout

<!-- end -->

## Read on

- [Layers in Angular](https://stainless-code.com/layers/frameworks/angular): every function of this package
- [Examples](https://stainless-code.com/layers/examples): a form, a drawer, a toast, progress, several steps, unsaved changes
- [Your UI library](https://stainless-code.com/layers/ui): the `<dialog>` element, Base UI, React Aria, Radix, UI SDK
- [All options](https://stainless-code.com/layers/reference/options) and [everything a component receives](https://stainless-code.com/layers/reference/call)
- [Questions and problems](https://stainless-code.com/layers/help)
- [Changelog](https://stainless-code.com/layers/changelog)

For coding agents, the package has a skill in `skills/angular-layers`, and every page of the site is there as Markdown: [llms.txt](https://stainless-code.com/layers/llms.txt).

Before version 1.0, a minor version can change a name or a behaviour. [What to expect](https://stainless-code.com/layers/concepts/principles#before-version-10).

MIT licence. [Source on GitHub](https://github.com/stainless-code/layers/tree/main/packages/angular)
