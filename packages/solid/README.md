# @stainless-code/solid-layers

<p align="center">
  <img src="https://stainless-code.com/layers/icon.svg" alt="Layers" height="48" />
</p>

**Open a dialog, drawer or toast from any line of your code and await the answer. For Solid 1.6 and newer versions of Solid 1.**

```ts
const ok = await confirm.open({ title: "Delete this project?" });
```

The dialog opens, somebody answers, and the next line has the answer. It works from a button, a store, a route or a request.

Layers keeps track of what is open, what waits, and who gets which answer. Your components draw it: with the `<dialog>` element of the browser, with your UI library, or with your own markup.

[![bundle size](https://deno.bundlejs.com/?q=@stainless-code/solid-layers&config=%7B%22esbuild%22%3A%7B%22external%22%3A%5B%22solid-js%22%5D%7D%7D&badge=detailed)](https://bundlejs.com/?q=@stainless-code/solid-layers&config=%7B%22esbuild%22%3A%7B%22external%22%3A%5B%22solid-js%22%5D%7D%7D)

## Install

```sh
npm i @stainless-code/solid-layers
```

The core comes along, so this is the only package you need.

## A confirm dialog

<!-- example: confirm-dialog/solid -->

`confirm.tsx`:

```tsx
import { layerOptions } from "@stainless-code/solid-layers";
import type { LayerComponentProps } from "@stainless-code/solid-layers";
import { createUniqueId, onCleanup, onMount } from "solid-js";

interface Question {
  title: string;
  action: string;
}

function ConfirmDialog(props: LayerComponentProps<Question, boolean>) {
  let dialog!: HTMLDialogElement;
  const title = createUniqueId();

  onMount(() => dialog.showModal());
  onCleanup(() => dialog.close());

  return (
    <dialog
      ref={dialog}
      aria-labelledby={title}
      onCancel={(event) => {
        event.preventDefault();
        void props.call.end(false);
      }}
    >
      <h2 id={title}>{props.payload.title}</h2>
      <button onClick={() => void props.call.end(false)}>Keep it</button>
      <button onClick={() => void props.call.end(true)}>
        {props.payload.action}
      </button>
    </dialog>
  );
}

export const confirm = layerOptions<Question, boolean>({
  key: ["confirm"],
  component: ConfirmDialog,
});
```

`App.tsx`:

```tsx
import {
  LayerClient,
  LayerClientContext,
  StackOutlet,
  useLayer,
} from "@stainless-code/solid-layers";
import { createSignal } from "solid-js";

import { confirm } from "./confirm";

function Project() {
  const dialog = useLayer(confirm);
  const [status, setStatus] = createSignal("The project is here.");

  async function remove() {
    const ok = await dialog.open({
      title: "Delete this project?",
      action: "Delete",
    });
    setStatus(ok ? "The project is deleted." : "You kept the project.");
  }

  return (
    <>
      <button onClick={remove}>Delete project</button>
      <p role="status">{status()}</p>
    </>
  );
}

export default function App() {
  return (
    <LayerClientContext.Provider value={new LayerClient()}>
      <Project />
      <StackOutlet />
    </LayerClientContext.Provider>
  );
}
```

<!-- end -->

[What each part does](https://stainless-code.com/layers/frameworks/solid#what-each-part-does).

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

- [Layers in Solid](https://stainless-code.com/layers/frameworks/solid): every function of this package
- [Examples](https://stainless-code.com/layers/examples): a form, a drawer, a toast, progress, several steps, unsaved changes
- [Your UI library](https://stainless-code.com/layers/ui): the `<dialog>` element, Base UI, React Aria, Radix
- [All options](https://stainless-code.com/layers/reference/options) and [everything a component receives](https://stainless-code.com/layers/reference/call)
- [Questions and problems](https://stainless-code.com/layers/help)
- [Changelog](https://stainless-code.com/layers/changelog)

For coding agents, the package has a skill in `skills/solid-layers`, and every page of the site is there as Markdown: [llms.txt](https://stainless-code.com/layers/llms.txt).

Before version 1.0, a minor version can change a name or a behaviour. [What to expect](https://stainless-code.com/layers/concepts/principles#before-version-10).

MIT licence. [Source on GitHub](https://github.com/stainless-code/layers/tree/main/packages/solid)
