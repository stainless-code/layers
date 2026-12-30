# @stainless-code/lit-layers

<p align="center">
  <img src="https://stainless-code.com/layers/icon.svg" alt="Layers" height="48" />
</p>

**Open a dialog, drawer or toast from any line of your code and await the answer. For Lit 3.2 and newer.**

```ts
const ok = await confirm.open({ title: "Delete this project?" });
```

The dialog opens, somebody answers, and the next line has the answer. It works from a button, a store, a route or a request.

Layers keeps track of what is open, what waits, and who gets which answer. Your components draw it: with the `<dialog>` element of the browser, with your UI library, or with your own markup.

[![bundle size](https://deno.bundlejs.com/?q=@stainless-code/lit-layers&config=%7B%22esbuild%22%3A%7B%22external%22%3A%5B%22lit%22%2C%22%40lit/context%22%5D%7D%7D&badge=detailed)](https://bundlejs.com/?q=@stainless-code/lit-layers&config=%7B%22esbuild%22%3A%7B%22external%22%3A%5B%22lit%22%2C%22%40lit/context%22%5D%7D%7D)

## Install

```sh
npm i @stainless-code/lit-layers @lit/context
```

`@lit/context` is how the elements find each other. The core comes along, so this is all you install.

## A confirm dialog

<!-- example: confirm-dialog/lit -->

`confirm-dialog.ts`:

```ts
import { layerOptions } from "@stainless-code/lit-layers";
import type { LayerCallContext } from "@stainless-code/lit-layers";
import { html, LitElement } from "lit";
import { customElement, property, query } from "lit/decorators.js";

interface Question {
  title: string;
  action: string;
}

/** The element with the focus, also when it is inside of another element. */
function focused() {
  let element = document.activeElement;
  while (element?.shadowRoot?.activeElement) {
    element = element.shadowRoot.activeElement;
  }
  return element as HTMLElement | null;
}

@customElement("confirm-dialog")
class ConfirmDialog extends LitElement {
  @property({ attribute: false }) call!: LayerCallContext<Question, boolean>;
  @property({ attribute: false }) payload!: Question;
  @query("dialog") dialog!: HTMLDialogElement;
  opener = focused();

  firstUpdated() {
    this.dialog.showModal();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.opener?.focus();
  }

  cancel(event: Event) {
    event.preventDefault();
    void this.call.end(false);
  }

  render() {
    return html`
      <dialog aria-labelledby="title" @cancel=${this.cancel}>
        <h2 id="title">${this.payload.title}</h2>
        <button @click=${() => this.call.end(false)}>Keep it</button>
        <button @click=${() => this.call.end(true)}>
          ${this.payload.action}
        </button>
      </dialog>
    `;
  }
}

export const confirm = layerOptions<Question, boolean>({
  key: ["confirm"],
  component: ConfirmDialog,
});
```

`project-app.ts`:

```ts
import {
  defineStackElements,
  provideLayerClient,
  useLayer,
} from "@stainless-code/lit-layers";
import { html, LitElement } from "lit";
import { customElement, state } from "lit/decorators.js";

import { confirm } from "./confirm-dialog";

defineStackElements();

@customElement("delete-project")
export class DeleteProject extends LitElement {
  dialog = useLayer(this, confirm);
  @state() status = "The project is here.";

  async remove() {
    const ok = await this.dialog.open({
      title: "Delete this project?",
      action: "Delete",
    });
    this.status = ok ? "The project is deleted." : "You kept the project.";
  }

  render() {
    return html`
      <button @click=${this.remove}>Delete project</button>
      <p role="status">${this.status}</p>
    `;
  }
}

@customElement("project-app")
export class ProjectApp extends LitElement {
  constructor() {
    super();
    provideLayerClient(this);
  }

  render() {
    return html`
      <delete-project></delete-project>
      <stack-outlet></stack-outlet>
    `;
  }
}
```

<!-- end -->

[What each part does](https://stainless-code.com/layers/frameworks/lit#what-each-part-does).

## What else it takes care of

<!-- page: start/introduction#what-else-it-takes-care-of -->

- [Three questions at once](https://stainless-code.com/layers/guides/one-at-a-time): show one, keep the others in line
- [Unsaved work](https://stainless-code.com/layers/guides/ask-before-closing): ask before something closes, however it was closed
- [Data that has to load first](https://stainless-code.com/layers/guides/load-data), with an error and a second try
- [Staying open while saving](https://stainless-code.com/layers/guides/save-before-closing), and closing when it worked
- [A dialog inside a dialog](https://stainless-code.com/layers/guides/one-inside-another): when the outer one goes, the inner one goes
- [Changing what is already open](https://stainless-code.com/layers/guides/change-what-is-open), such as the progress of an upload
- [Sliding out before it goes](https://stainless-code.com/layers/guides/animate), while your code goes on
- [Closing everything](https://stainless-code.com/layers/guides/close-everything), for example at logout

<!-- end -->

## Read on

- [Layers in Lit](https://stainless-code.com/layers/frameworks/lit): every function of this package
- [Examples](https://stainless-code.com/layers/examples): a form, a drawer, a toast, progress, several steps, unsaved changes
- [Your UI library](https://stainless-code.com/layers/ui): the `<dialog>` element, Base UI, React Aria, Radix
- [All options](https://stainless-code.com/layers/reference/options) and [everything a component receives](https://stainless-code.com/layers/reference/call)
- [Questions and problems](https://stainless-code.com/layers/help)
- [Changelog](https://stainless-code.com/layers/changelog)

For coding agents, the package has a skill in `skills/lit-layers`, and every page of the site is there as Markdown: [llms.txt](https://stainless-code.com/layers/llms.txt).

Before version 1.0, a minor version can change a name or a behaviour. [What to expect](https://stainless-code.com/layers/concepts/principles#before-version-10).

MIT licence. [Source on GitHub](https://github.com/stainless-code/layers/tree/main/packages/lit)
