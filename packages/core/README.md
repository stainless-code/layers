# @stainless-code/layers

<p align="center">
  <img src="https://stainless-code.com/layers/icon.svg" alt="Layers" height="48" />
</p>

**Open a dialog, drawer or toast from any line of your code and await the answer. This is the core: it has no dependencies and knows no framework.**

```ts
const ok = await confirm.open({ title: "Delete this project?" });
```

The dialog opens, somebody answers, and the next line has the answer. It works from a button, a store, a route or a request.

Layers keeps track of what is open, what waits, and who gets which answer. Your components draw it: with the `<dialog>` element of the browser, with your UI library, or with your own markup.

[![bundle size](https://deno.bundlejs.com/?q=@stainless-code/layers&badge=detailed)](https://bundlejs.com/?q=@stainless-code/layers)

## Install

```sh
npm i @stainless-code/layers
```

For React, Vue, Svelte, Solid, Angular, Preact, Lit or Alpine, install [the package of your framework](https://stainless-code.com/layers/frameworks). It contains this one.

## A confirm dialog

<!-- example: confirm-dialog/plain -->

`confirm.ts`:

```ts
import { layerOptions } from "@stainless-code/layers";
import type { LayerCallContext } from "@stainless-code/layers";

interface Question {
  title: string;
  action: string;
}

function confirmDialog(
  call: LayerCallContext<Question, boolean>,
  payload: Question,
) {
  const dialog = document.createElement("dialog");
  dialog.ariaLabel = payload.title;
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    void call.end(false);
  });

  const title = document.createElement("h2");
  title.textContent = payload.title;
  const keep = document.createElement("button");
  keep.textContent = "Keep it";
  keep.addEventListener("click", () => void call.end(false));
  const go = document.createElement("button");
  go.textContent = payload.action;
  go.addEventListener("click", () => void call.end(true));

  dialog.append(title, keep, go);
  return dialog;
}

export const confirm = layerOptions<Question, boolean>({
  key: ["confirm"],
  component: confirmDialog,
});
```

`outlet.ts`:

```ts
import { createCallContext } from "@stainless-code/layers";
import type { LayerClient } from "@stainless-code/layers";

type Component = (call: unknown, payload: unknown) => HTMLDialogElement;

/** Draws a dialog for each layer of the stack, and takes it away when the layer goes. */
export function drawLayers(client: LayerClient, parent: HTMLElement) {
  const stack = client.getStack();
  const drawn = new Map<string, HTMLDialogElement>();

  function draw() {
    const states = stack.getSnapshot();

    for (const [id, dialog] of drawn) {
      if (states.some((state) => state.id === id)) continue;
      dialog.close();
      dialog.remove();
      drawn.delete(id);
    }

    for (const state of states) {
      const layer = stack.getLayer(state.id);
      if (!layer || drawn.has(state.id)) continue;
      const component = layer.component as Component;
      const call = createCallContext(stack, layer, state);
      const dialog = component(call, state.payload);
      drawn.set(state.id, dialog);
      parent.append(dialog);
      dialog.showModal();
    }
  }

  draw();
  return stack.subscribe(draw);
}
```

`app.ts`:

```ts
import { createLayer, LayerClient } from "@stainless-code/layers";

import { confirm } from "./confirm";
import { drawLayers } from "./outlet";

const client = new LayerClient();
const dialog = createLayer(confirm, client);
drawLayers(client, document.body);

const button = document.createElement("button");
button.textContent = "Delete project";
const status = document.createElement("p");
status.role = "status";
status.textContent = "The project is here.";
document.body.append(button, status);

button.addEventListener("click", async () => {
  const ok = await dialog.open({
    title: "Delete this project?",
    action: "Delete",
  });
  status.textContent = ok ? "The project is deleted." : "You kept the project.";
});
```

<!-- end -->

[What the outlet needs](https://stainless-code.com/layers/frameworks/your-own#what-the-outlet-needs), and how to connect another framework.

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

- [Layers without a framework](https://stainless-code.com/layers/frameworks/your-own): what an outlet needs, and a whole example
- [Examples](https://stainless-code.com/layers/examples): a form, a drawer, a toast, progress, several steps, unsaved changes
- [Your UI library](https://stainless-code.com/layers/ui): the `<dialog>` element, Base UI, React Aria, Radix, UI SDK
- [All options](https://stainless-code.com/layers/reference/options) and [everything a component receives](https://stainless-code.com/layers/reference/call)
- [Questions and problems](https://stainless-code.com/layers/help)
- [Changelog](https://stainless-code.com/layers/changelog)

For coding agents, the package has a skill in `skills/layers`, and every page of the site is there as Markdown: [llms.txt](https://stainless-code.com/layers/llms.txt).

Before version 1.0, a minor version can change a name or a behaviour. [What to expect](https://stainless-code.com/layers/concepts/principles#before-version-10).

MIT licence. [Source on GitHub](https://github.com/stainless-code/layers/tree/main/packages/core)
