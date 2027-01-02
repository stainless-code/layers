---
name: svelte-layers
description: Open dialogs, drawers, toasts and other layers in Svelte (runes and stores) with @stainless-code/svelte-layers and await the answer. Use when code has to ask the user something and go on with the answer. Use when a modal, confirm, drawer, sheet, popover or toast is added or changed, or when several pile up, wait in line, load, save, animate or must not close yet.
license: MIT
keywords:
  - tanstack-intent
  - svelte
  - modal
  - dialog
  - stack
  - typescript
metadata:
  library: "@stainless-code/svelte-layers"
  library_version: "0.3.2"
  framework: "svelte"
sources:
  - https://stainless-code.com/layers/frameworks/svelte
  - https://stainless-code.com/layers/reference/options
  - https://stainless-code.com/layers/reference/call
---

# Layers in Svelte

`@stainless-code/svelte-layers` opens dialogs, drawers and toasts from any line of code, and brings the answer back to that line. It keeps track of what is open, what waits, and who gets which answer. The components of the app draw it. The package exports everything from the core `@stainless-code/layers` too, so it is the only import.

<!-- page: frameworks/svelte -->

For Svelte 5.7 and newer. [Svelte 3 and 4](#svelte-3-and-4) have an import of their own.

```sh
npm i @stainless-code/svelte-layers
```

## A confirm dialog

`ConfirmDialog.svelte`:

```svelte
<script lang="ts">
  import type { LayerCallContext } from "@stainless-code/svelte-layers";

  import type { Question } from "./confirm";

  let {
    call,
    payload,
  }: { call: LayerCallContext<Question, boolean>; payload: Question } =
    $props();

  const title = $props.id();

  function modal(dialog: HTMLDialogElement) {
    const opener = document.activeElement as HTMLElement | null;
    dialog.showModal();
    return () => opener?.focus();
  }

  function cancel(event: Event) {
    event.preventDefault();
    void call.end(false);
  }
</script>

<dialog {@attach modal} aria-labelledby={title} oncancel={cancel}>
  <h2 id={title}>{payload.title}</h2>
  <button onclick={() => call.end(false)}>Keep it</button>
  <button onclick={() => call.end(true)}>{payload.action}</button>
</dialog>
```

`confirm.ts`:

```ts
import { layerOptions } from "@stainless-code/svelte-layers";

export interface Question {
  title: string;
  action: string;
}

export const confirm = layerOptions<Question, boolean>({
  key: ["confirm"],
});
```

`App.svelte`:

```svelte
<script lang="ts">
  import { createLayer, setLayerClient, useStack } from "@stainless-code/svelte-layers";
  import type { LayerCallContext } from "@stainless-code/svelte-layers";

  import { confirm } from "./confirm";
  import type { Question } from "./confirm";
  import ConfirmDialog from "./ConfirmDialog.svelte";

  setLayerClient();
  const layers = useStack();
  const dialog = createLayer(confirm);
  let status = $state("The project is here.");

  async function remove() {
    const ok = await dialog.open({
      title: "Delete this project?",
      action: "Delete",
    });
    status = ok ? "The project is deleted." : "You kept the project.";
  }
</script>

<button onclick={remove}>Delete project</button>
<p role="status">{status}</p>

{#each layers.current as layer (layer.id)}
  {@const call = layers.callFor(layer)}
  {#if call}
    <ConfirmDialog
      call={call as LayerCallContext<Question, boolean>}
      payload={layer.payload as Question}
    />
  {/if}
{/each}
```

`{@attach modal}` needs Svelte 5.29. Before that, use an action: `use:modal`, and return `{ destroy }` from it.

## What each file does

- **`confirm.ts`** describes the layer: the first type is what it gets, the second is what it answers. In Svelte, the options name them, because you draw the component yourself and the options don’t know it.
- **`ConfirmDialog.svelte`** draws it, and `call.end(answer)` sends the answer back.
- **`App.svelte`** holds what is open, asks, and draws. There is no outlet: you write the `{#each}` yourself.

With several kinds of dialogs, give each kind a stack of its own, or choose the component by the first part of `layer.key`:

```svelte
{#if layer.key[0] === "confirm"}
```

Keep the id in the `{#each}`. Without it, Svelte reuses the dialog of the layer that has just gone.

## All functions

| You want to                      | Use                                                                        |
| -------------------------------- | -------------------------------------------------------------------------- |
| Hold what is open                | `setLayerClient(client)`. Without `client`, it makes one                   |
| Draw a stack                     | `useStack({ stack })`, with `.current` and `.callFor(layer)`               |
| Open a layer from a component    | `createLayer(options)`                                                     |
| Open a layer from any other code | `createLayerHandle(options, client)`                                       |
| Know what is open                | `useStack({ stack, select })`, or `createLayerState({ key })` for one kind |
| Know what waits                  | `createQueuedStack`, `createLayerQueuedState`                              |
| Stay open while saving           | `useMutationFlow(call)`                                                    |
| Open a dialog inside a dialog    | `useLayerGroup(call)`                                                      |
| Get the client                   | `useLayerClient()`                                                         |

`createLayer` gives you `state`, `queued` and `top` beside `open`. Read them in the markup, in `$derived` or in `$effect`, and Svelte follows them: `dialog.top` is the dialog on top, or `null`. Don’t take them apart with `{ top }`, or Svelte loses track.

## Svelte 3 and 4

Import from `@stainless-code/svelte-layers/store`. The functions have the same names and return stores, so you read them with `$`. For the markup there is `callFor(client, stack, layer)`.

`ConfirmDialog.svelte`:

```svelte
<script lang="ts">
  import type { LayerCallContext } from "@stainless-code/svelte-layers/store";

  import type { Question } from "./confirm";

  export let call: LayerCallContext<Question, boolean>;
  export let payload: Question;

  function modal(dialog: HTMLDialogElement) {
    const opener = document.activeElement as HTMLElement | null;
    dialog.showModal();
    return { destroy: () => opener?.focus() };
  }
</script>

<dialog
  use:modal
  aria-label={payload.title}
  on:cancel|preventDefault={() => call.end(false)}
>
  <h2>{payload.title}</h2>
  <button on:click={() => call.end(false)}>Keep it</button>
  <button on:click={() => call.end(true)}>{payload.action}</button>
</dialog>
```

`confirm.ts`:

```ts
import { layerOptions } from "@stainless-code/svelte-layers/store";

export interface Question {
  title: string;
  action: string;
}

export const confirm = layerOptions<Question, boolean>({
  key: ["confirm"],
});
```

`App.svelte`:

```svelte
<script lang="ts">
  import { callFor, createLayer, setLayerClient } from "@stainless-code/svelte-layers/store";
  import type { LayerCallContext, LayerState } from "@stainless-code/svelte-layers/store";

  import { confirm } from "./confirm";
  import type { Question } from "./confirm";
  import ConfirmDialog from "./ConfirmDialog.svelte";

  const client = setLayerClient();
  const { open, state: layers } = createLayer(confirm);
  let status = "The project is here.";

  const callOf = (layer: LayerState<Question, boolean>) =>
    callFor(client, "default", layer as LayerState) as LayerCallContext<Question, boolean>;

  async function remove() {
    const ok = await open({
      title: "Delete this project?",
      action: "Delete",
    });
    status = ok ? "The project is deleted." : "You kept the project.";
  }
</script>

<button on:click={remove}>Delete project</button>
<p role="status">{status}</p>

{#each $layers as layer (layer.id)}
  <ConfirmDialog call={callOf(layer)} payload={layer.payload} />
{/each}
```

This import works in Svelte 5 too. Use one of the two in an app, not both: each has a client of its own.

<!-- end -->

## Rules

<!-- text: skill-rules -->

1. **Ask, and go on in the next line.** No `isOpen` flag, no `onConfirm` callback beside it: `const ok = await dialog.open(payload)`.
2. **Every way out answers.** Buttons, Escape, a click outside, a close button: each one calls `call.end(answer)`. If one doesn’t, the line with `await` waits for ever. Escape sends `cancel` to a `<dialog>`, so handle it. [A `Modal` that does](https://stainless-code.com/layers/ui/dialog-element/svelte.md).
3. **Name both types once, in the component:** `LayerComponentProps<Payload, Answer>`. `layerOptions({ key, component })` takes them from there. Only in Svelte and Alpine, or without a `component` in the options, the options name them: `layerOptions<Payload, Answer>`. If somebody can close without an answer, the type says so: `string | undefined`. Then check for `undefined` where you ask.
4. **Something has to hold the layers, and something has to draw them.** Do both once, high in the app. A `stack` with a name of its own needs something that draws that stack.
5. **A `key` is a list that says what it is,** such as `["confirm"]` or `["upload", file.id]`. Only texts, finite numbers, `true`, `false`, `null`, and lists and plain objects of these.
6. **`open` always opens one more.** To change the open one, take `update(patch)` or `upsert(payload)`.
7. **A layer can go without an answer:** after `cancelAll`, or when the dialog around it closes. Then `open` rejects with a `LayerCancelledError`. Ask `isLayerCancelledError(error)` before you report it as a failure.
8. **The code goes on with the answer, not after the animation.** `exitingDelay` keeps the dialog on the page while your code already works.
9. **Layers draws nothing.** Focus, labels and keyboard come from the `<dialog>` element with `showModal()`, or from the UI library of the app. Look at what the app already uses and [connect that](https://stainless-code.com/layers/ui.md).
10. **On a server, each request has its own client.** One in a shared file mixes up the users. [More about servers](https://stainless-code.com/layers/guides/server.md).

<!-- end -->

## What a component receives

<!-- page: reference/call#what-it-is-told -->

| Name           | What it is                                                         |
| -------------- | ------------------------------------------------------------------ |
| `payload`      | What `open` got. It changes with `update`                          |
| `data`         | What `loadFn` has loaded, or `undefined`                           |
| `error`        | Why loading failed, or `undefined`                                 |
| `phase`        | How far it is: `"pending"`, `"active"`, `"error"` or `"dismissed"` |
| `transition`   | How it moves: `"entering"`, `"settled"` or `"exiting"`             |
| `dismissing`   | `true` while a blocker decides                                     |
| `actionStatus` | `"running"` while it saves, otherwise `"idle"`                     |
| `call`         | Everything below                                                   |

<!-- end -->

And what it can do:

<!-- page: reference/call#what-it-can-do -->

| Function                          | What it does                                                                                                                               |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `call.end(answer, { force })`     | Closes the layer, and gives the answer to the code that waits. Returns a promise: `true` when it closes, `false` after a no from a blocker |
| `call.dismiss(answer, { force })` | The same function under another name                                                                                                       |
| `call.update(patch)`              | Changes its own payload                                                                                                                    |
| `call.addBlocker(ask)`            | Asks before closing. Returns the function that removes it                                                                                  |
| `call.settle()`                   | Ends the animation, in or out                                                                                                              |
| `call.setRunning(isRunning)`      | Sets `actionStatus`. `useMutationFlow` does it for you                                                                                     |

The answer can be left out when [its type allows `undefined`](https://stainless-code.com/layers/concepts/keys-and-types.md). To force without an answer, write `call.end(undefined, { force: true })`.

<!-- end -->

## Options

### A layer

<!-- page: reference/options#a-layer -->

For `layerOptions`, and for `client.open`, which also takes the `payload`:

```ts
export const confirm = layerOptions({
  key: ["confirm"],
  component: ConfirmDialog,
});
```

The types come from the component. [In some cases](https://stainless-code.com/layers/concepts/keys-and-types.md) you name them here: `layerOptions<Question, boolean>({ … })`.

| Option          | What it does                                                                      | Default                           |
| --------------- | --------------------------------------------------------------------------------- | --------------------------------- |
| `key`           | Says what it is. A list, such as `["confirm"]`                                    | You have to give it               |
| `component`     | Draws it. It receives `call`, `payload` and more                                  | Without one, you draw it yourself |
| `stack`         | The name of the pile on which it lies                                             | `"default"`                       |
| `enteringDelay` | For how long `transition` is `"entering"`, in milliseconds                        | `0`                               |
| `exitingDelay`  | For how long it stays after the answer, for an animation, in milliseconds         | `0`                               |
| `loadFn`        | Loads data. It gets `{ payload, signal }`                                         | No loading                        |
| `validate`      | Checks the payload before anything appears: a schema, or a function               | No check                          |
| `upsert`        | With `true`, `open` changes an open layer with the same key instead of adding one | `false`                           |

To give something to all layers of a stack, pass it to the outlet: [`call.root`](https://stainless-code.com/layers/reference/call.md). The outlet of Alpine doesn’t take anything.

<!-- end -->

### A stack

<!-- page: reference/options#a-stack -->

For `defaultStackOptions` of the client, and for `client.ensureStack`:

| Option              | What it does                                                                                         | Default         |
| ------------------- | ---------------------------------------------------------------------------------------------------- | --------------- |
| `scope.strategy`    | `"serial"` shows one at a time, `"parallel"` lets them pile up                                       | `"parallel"`    |
| `scope.onLoadError` | With `"serial"`, what a failed load does: `"block"` holds the line, `"advance"` lets the next one in | `"block"`       |
| `gcTime`            | How long loaded data is kept after closing, in milliseconds                                          | `0`             |
| `dismissAllMode`    | What `dismissAll` does with a layer that says no: `"skipBlocked"`, `"stopAtBlocked"` or `"force"`    | `"skipBlocked"` |

They count when the stack is used for the first time, and can’t be changed afterwards.

<!-- end -->

### The client

<!-- page: reference/options#the-client -->

```ts
const client = new LayerClient({
  defaultStackOptions: {
    toasts: { scope: { strategy: "serial" } },
    people: { gcTime: 60_000 },
  },
});
```

This client in a file is for the browser. [On a server](https://stainless-code.com/layers/guides/server.md), all visitors would share it.

| Option                | What it does                           | Default                            |
| --------------------- | -------------------------------------- | ---------------------------------- |
| `defaultStackOptions` | The options of each stack, by its name | Every stack has the defaults above |

<!-- end -->

### When you close

<!-- page: reference/options#when-you-close -->

For `call.end(answer, options)` and `handle.dismiss(answer, options)`:

| Option  | What it does                    | Default                      |
| ------- | ------------------------------- | ---------------------------- |
| `force` | Closes without asking a blocker | `false`                      |
| `id`    | On a handle: exactly this layer | The one on top with this key |

For `dismissAll(answer, options)`, there is `mode`, with the same values as `dismissAllMode`.

<!-- end -->

## Handle

<!-- page: reference/client#handle -->

From `useLayer(options)` in a component, or [`createLayer(options, client)`](https://stainless-code.com/layers/guides/open-from-anywhere.md) anywhere else.

| Function                         | What it does                                                                                                                     |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `open(payload)`                  | Opens a layer and returns the promise of its answer                                                                              |
| `upsert(payload)`                | Changes the open one, or opens one                                                                                               |
| `update(patch, { id })`          | Changes some fields of the open one                                                                                              |
| `dismiss(answer, { id, force })` | Closes the one on top with this key, and answers for it. Returns a promise: `false` when a blocker said no, or when none is open |
| `cancelQueued(answer, { id })`   | Takes one out of the line. Returns whether there was one                                                                         |

| Value     | What it is                                                                                                      |
| --------- | --------------------------------------------------------------------------------------------------------------- |
| `current` | The layer that this handle has opened last, or `null` when it is gone. `current.state` has all that it receives |
| `stack`   | The stack below                                                                                                 |
| `client`  | The client below                                                                                                |
| `options` | The options that you gave                                                                                       |

`useLayer` adds three that follow every change: `state` is the list of open layers with this key, `queued` the list of those that wait, and `top` the one on top, or `null`. [How to read them](https://stainless-code.com/layers/frameworks.md) differs a little between frameworks.

<!-- end -->

## Questions and problems

<!-- questions: 10 -->

**Why does nothing appear when I open a dialog?**
Something has to draw it. Put a `StackOutlet` into your app, [or what your framework has instead](https://stainless-code.com/layers/frameworks.md). If your options name a `stack`, the outlet needs the same name: `<StackOutlet stack="toasts" />`. While you develop, the console says `Nothing shows the stack …` and names the other stacks. On a stack that [shows one at a time](https://stainless-code.com/layers/guides/one-at-a-time.md), the layer may still wait for the one before.

**What do “No StackProvider found” and “No LayerClient” mean?**
The code that asks is outside of the part that holds what is open. Put the provider around your whole app. In [Vue](https://stainless-code.com/layers/frameworks/vue.md), a component can’t ask with the client that it provides itself, so ask one component below.

**What does “No component for layer” mean?**
The outlet found an open layer and doesn’t know how to draw it. Give the options a `component`, or [draw the layers yourself](https://stainless-code.com/layers/guides/draw-it-yourself.md).

**Why does the answer never come?**
The line waits until `call.end` is called. Often Escape has closed the `<dialog>` in the browser, but your component didn’t answer: handle its `cancel` event, [as in this example](https://stainless-code.com/layers/ui/dialog-element/svelte.md). Or a [blocker](https://stainless-code.com/layers/guides/ask-before-closing.md) said no.

**Why does my dialog stay open? Why won’t it close?**
Often a [blocker](https://stainless-code.com/layers/guides/ask-before-closing.md) said no, or it still waits for its own answer. `dismiss` closes the one on top with this key: opened twice, the same dialog lies below. A layer that waits in line needs its `id`, or [`cancelQueued`](https://stainless-code.com/layers/guides/one-at-a-time.md). `dismissAll` closes one stack, so [give it the name](https://stainless-code.com/layers/guides/close-everything.md).

**Why is the answer undefined?**
Someone closed the dialog without one: `call.end()` sends `undefined`, and so does `dismissAll()`. Allow it in the type, such as `string | undefined`, and check for it where you ask.

**Why does the same dialog open twice?**
Each `open` opens one more, for example after a double click. They lie exactly on top of each other, so it looks as if a button had to be clicked twice. `upsert` changes the open one instead: [Change what is already open](https://stainless-code.com/layers/guides/change-what-is-open.md).

**What is a LayerCancelledError?**
The layer went away without an answer, because `cancelAll` was called, or because the dialog or the component that it belongs to went away. It isn’t a failure. [See how to tell them apart](https://stainless-code.com/layers/guides/errors.md).

**Why is the focus gone after the dialog closes?**
The browser gives it back when `close()` runs on the `<dialog>` before it leaves the page. [The example shows where](https://stainless-code.com/layers/ui/dialog-element/svelte.md). UI libraries have their own way, and [Layers with your UI library](https://stainless-code.com/layers/ui.md) names it.

**Why does a toast stay longer when another one comes?**
Its timer starts again with every render. `call` is a new object each time, so leave it out of the list of the effect. [The toast example](https://stainless-code.com/layers/examples/toast/svelte.md) does that.

<!-- end -->

## A page for each task

Open the one that fits before you write it yourself. Their programs are tested. Each address is a Markdown file, for Svelte alone where the code differs.

<!-- pages -->

- [Ask before you delete](https://stainless-code.com/layers/examples/confirm-dialog/svelte.md): A confirm dialog that any function can call. The answer is true or false, and Escape counts as a no. For React, Vue, Svelte and five more.
- [A form that gives you its values](https://stainless-code.com/layers/examples/form-dialog/svelte.md): Open a small form in a dialog and get the values back as a typed object, or undefined when it was closed. In eight frameworks.
- [A drawer that slides in and out](https://stainless-code.com/layers/examples/drawer/svelte.md): Open a drawer from the side and let it slide out before it goes. Your code gets the answer at once, not after the animation.
- [Open a menu at its button](https://stainless-code.com/layers/examples/menu/svelte.md): A menu at the button that opened it, with arrow keys, Escape and a click outside. It gives back what somebody chose, in eight frameworks.
- [Show a toast](https://stainless-code.com/layers/examples/toast/svelte.md): Show toasts from any code, several at once or one by one. They leave on their own, wait while you point at them, and can undo.
- [Show progress](https://stainless-code.com/layers/examples/progress/svelte.md): One toast or dialog that follows an upload: 10 percent, 60 percent, done. It is updated, not opened again. In eight frameworks.
- [Several steps in a row](https://stainless-code.com/layers/examples/several-steps/svelte.md): Open three steps at once and let them appear one after another. Go on, skip one, or skip the rest. In eight frameworks.
- [You have unsaved changes](https://stainless-code.com/layers/examples/unsaved-changes/svelte.md): Ask before someone leaves a page with unsaved work, and go on only when they say so. With React Router, TanStack Router, Vue Router and Angular Router.
- [Layers with your UI library](https://stainless-code.com/layers/ui.md): Layers opens, waits and answers. The look, the focus and the keyboard come from your UI library. How the two meet, in four lines.
- [Layers with the dialog element](https://stainless-code.com/layers/ui/dialog-element/svelte.md): The browser’s own dialog element brings focus, Escape and a backdrop. How to connect it to Layers, and four things that are easy to miss.
- [Layers with Base UI](https://stainless-code.com/layers/ui/base-ui.md): A confirm dialog, a drawer that slides out, and a dialog inside a dialog with Base UI, opened with await from any code. Tested.
- [Layers with React Aria](https://stainless-code.com/layers/ui/react-aria.md): A confirm dialog, a drawer that slides out, and a dialog inside a dialog with React Aria Components, opened with await from any code. Tested.
- [Layers with Radix and shadcn/ui](https://stainless-code.com/layers/ui/radix.md): Your Radix or shadcn/ui dialog, opened with await from any code. A confirm dialog, a drawer, a dialog inside a dialog, and the focus that comes back.
- [Layers with UI SDK](https://stainless-code.com/layers/ui/ui-sdk.md): A confirm dialog, a drawer that slides out, and a dialog inside a dialog with UI SDK, opened with await from any code. Tested in React and Vue.
- [Open from any code](https://stainless-code.com/layers/guides/open-from-anywhere.md): Open a dialog from a store, a request handler or a plain function. No hook, no context, and the answer comes back to that line.
- [Show one at a time](https://stainless-code.com/layers/guides/one-at-a-time.md): Three messages arrive together. Show the first, keep the others in line, and see or cancel what waits.
- [Ask before closing](https://stainless-code.com/layers/guides/ask-before-closing.md): Someone typed into a form and presses Escape. Ask first, close only when they agree, and see how to close without asking.
- [Load data for a dialog](https://stainless-code.com/layers/guides/load-data.md): Open at once, load the details, show an error with a retry, and keep the data for the next time.
- [Stay open while saving](https://stainless-code.com/layers/guides/save-before-closing.md): Keep the dialog open until the server has answered. Close when it worked, show the error when it didn’t.
- [A dialog inside a dialog](https://stainless-code.com/layers/guides/one-inside-another.md): Open a question from inside a dialog. When the outer one goes, the inner one goes with it.
- [Escape in stacked dialogs](https://stainless-code.com/layers/guides/escape.md): Somebody holds Escape a moment too long, and every open dialog is gone. A few lines that let one press close one dialog, in any framework.
- [Change what is already open](https://stainless-code.com/layers/guides/change-what-is-open.md): Update a text or a number in an open layer, or make sure that only one of its kind exists.
- [Animate opening and closing](https://stainless-code.com/layers/guides/animate.md): Let a layer fade or slide out before it goes. With CSS, with Motion, and with less motion for those who ask for it.
- [Check what a dialog is given](https://stainless-code.com/layers/guides/check-the-input.md): A schema from Zod, Valibot or ArkType, or your own function, checks what a dialog is given before anything appears.
- [When something goes wrong](https://stainless-code.com/layers/guides/errors.md): Every error of Layers: when it comes, who gets it, and how to tell a cancelled dialog from a real failure.
- [Close everything](https://stainless-code.com/layers/guides/close-everything.md): On logout or a new page: close all layers, ask those with unsaved work, or cancel them at once.
- [Open from state or a route](https://stainless-code.com/layers/guides/open-from-state.md): A dialog that follows a value or an address: open while it is there, closed when it is gone.
- [Draw the layers yourself](https://stainless-code.com/layers/guides/draw-it-yourself.md): Leave out the ready-made outlet and draw the list of layers as you like, for example only the newest three toasts.
- [Layers with server rendering](https://stainless-code.com/layers/guides/server.md): Give each request a client of its own, so that nobody sees the dialog of someone else. With Next.js, Nuxt and SvelteKit.
- [Layers in React Native](https://stainless-code.com/layers/guides/react-native.md): Ask a question in a React Native app and await the answer. One Modal draws every layer, so that a dialog can stand on another one on iOS.
- [Test code that opens a dialog](https://stainless-code.com/layers/guides/test.md): Answer a dialog from a test, with or without a browser, and check what your code does with yes and no.
- [See what is open](https://stainless-code.com/layers/guides/inspect.md): A panel for TanStack Devtools shows every stack and what waits, and closes layers for you.
- [How Layers fits together](https://stainless-code.com/layers/concepts/how-it-fits.md): A client holds stacks, a stack holds layers, and an outlet draws them. What each one knows, and where your code begins.
- [The life of a layer](https://stainless-code.com/layers/concepts/life-of-a-layer.md): From open to gone: waiting, loading, entering, settled, leaving. When your code gets the answer, and when the screen is empty.
- [Stacks, keys and types](https://stainless-code.com/layers/concepts/keys-and-types.md): What a key identifies, when two layers are the same, and how the types get from the component to the code that asks.
- [You draw, Layers waits](https://stainless-code.com/layers/concepts/principles.md): The rules behind Layers, each with what it means for your app, and what to expect from versions before 1.0.

<!-- end -->

Everything in one file: [llms-full.txt](https://stainless-code.com/layers/llms-full.txt).
