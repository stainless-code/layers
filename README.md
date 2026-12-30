# Layers

<p align="center">
  <img src="https://stainless-code.com/layers/icon.svg" alt="Layers" height="48" />
</p>

**Open a dialog, drawer or toast from any line of your code and await the answer.**

```ts
const ok = await confirm.open({ title: "Delete this project?" });
```

The dialog opens, somebody answers, and the next line has the answer. It works from a button, a store, a route or a request.

Layers keeps track of what is open, what waits, and who gets which answer. Your components draw it: with the `<dialog>` element of the browser, with your UI library, or with your own markup.

**[Read the docs](https://stainless-code.com/layers)** · [Your first dialog](https://stainless-code.com/layers/start/quickstart) · [Examples](https://stainless-code.com/layers/examples) · [Compare](https://stainless-code.com/layers/compare) · [Roadmap](https://stainless-code.com/layers/roadmap)

[![core bundle size](https://deno.bundlejs.com/?q=@stainless-code/layers&badge=detailed)](https://bundlejs.com/?q=@stainless-code/layers)

## Install

Take the package of your framework. It contains the core, so it is the only one you need:

```sh
npm i @stainless-code/react-layers
```

| For                                                 | Package                                                                                                                    | How it works there                                                           |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| React 18 and 19                                     | [`@stainless-code/react-layers`](packages/react)                                                                           | [Layers in React](https://stainless-code.com/layers/frameworks/react)        |
| Vue 3.3 and newer                                   | [`@stainless-code/vue-layers`](packages/vue)                                                                               | [Layers in Vue](https://stainless-code.com/layers/frameworks/vue)            |
| Svelte 5.7 and newer, or Svelte 3 and 4 with stores | [`@stainless-code/svelte-layers`](packages/svelte)                                                                         | [Layers in Svelte](https://stainless-code.com/layers/frameworks/svelte)      |
| Solid 1.6 and newer 1.x                             | [`@stainless-code/solid-layers`](packages/solid)                                                                           | [Layers in Solid](https://stainless-code.com/layers/frameworks/solid)        |
| Angular 17 and newer                                | [`@stainless-code/angular-layers`](packages/angular)                                                                       | [Layers in Angular](https://stainless-code.com/layers/frameworks/angular)    |
| Preact 10.19 and newer                              | [`@stainless-code/preact-layers`](packages/preact)                                                                         | [Layers in Preact](https://stainless-code.com/layers/frameworks/preact)      |
| Lit 3.2 and newer                                   | [`@stainless-code/lit-layers`](packages/lit)                                                                               | [Layers in Lit](https://stainless-code.com/layers/frameworks/lit)            |
| Alpine 3.13 and newer                               | [`@stainless-code/alpine-layers`](packages/alpine)                                                                         | [Layers in Alpine](https://stainless-code.com/layers/frameworks/alpine)      |
| No framework, or your own                           | [`@stainless-code/layers`](packages/core)                                                                                  | [Without a framework](https://stainless-code.com/layers/frameworks/your-own) |
| Seeing what is open                                 | [`@stainless-code/react-layers-devtools`](packages/react-devtools), [`@stainless-code/layers-devtools`](packages/devtools) | [The panel](https://stainless-code.com/layers/guides/inspect)                |

## A confirm dialog in React

<!-- example: confirm-dialog/react -->

`confirm.tsx`:

```tsx
import { layerOptions } from "@stainless-code/react-layers";
import type { LayerComponentProps } from "@stainless-code/react-layers";
import { useId, useLayoutEffect, useRef } from "react";

interface Question {
  title: string;
  action: string;
}

function ConfirmDialog({
  call,
  payload,
}: LayerComponentProps<Question, boolean>) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();

  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={title}
      onCancel={(event) => {
        event.preventDefault();
        void call.end(false);
      }}
    >
      <h2 id={title}>{payload.title}</h2>
      <button onClick={() => void call.end(false)}>Keep it</button>
      <button onClick={() => void call.end(true)}>{payload.action}</button>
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
  StackOutlet,
  StackProvider,
  useLayer,
} from "@stainless-code/react-layers";
import { useState } from "react";

import { confirm } from "./confirm";

function Project() {
  const dialog = useLayer(confirm);
  const [status, setStatus] = useState("The project is here.");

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
      <p role="status">{status}</p>
    </>
  );
}

export default function App() {
  return (
    <StackProvider>
      <Project />
      <StackOutlet />
    </StackProvider>
  );
}
```

<!-- end -->

The same [in eight frameworks](https://stainless-code.com/layers/examples/confirm-dialog).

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

## For coding agents

Each package has a skill in `skills/`, and every page of the site is there as Markdown: [llms.txt](https://stainless-code.com/layers/llms.txt).

## Before version 1.0

A patch fixes something and breaks nothing on purpose. A minor version can change a name or a behaviour, and the [changelog](https://stainless-code.com/layers/changelog) says what to look at. [What to expect](https://stainless-code.com/layers/concepts/principles#before-version-10).

## Work on Layers

This repository uses [Bun workspaces](https://bun.sh/docs/install/workspaces):

```sh
bun install
bun run check # build, format, lint, tests and types
```

[CONTRIBUTING.md](.github/CONTRIBUTING.md) says how to contribute, [AGENTS.md](AGENTS.md) what coding agents need to know.

MIT licence.
