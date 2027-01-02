# @stainless-code/svelte-layers

<p align="center">
  <img src="https://stainless-code.com/layers/icon.svg" alt="Layers" height="48" />
</p>

**Open a dialog, drawer or toast from any line of your code and await the answer. For Svelte 5.7 and newer with runes, and for Svelte 3 and 4 with stores.**

```ts
const ok = await confirm.open({ title: "Delete this project?" });
```

The dialog opens, somebody answers, and the next line has the answer. It works from a button, a store, a route or a request.

Layers keeps track of what is open, what waits, and who gets which answer. Your components draw it: with the `<dialog>` element of the browser, with your UI library, or with your own markup.

[![bundle size](https://deno.bundlejs.com/?q=@stainless-code/svelte-layers&config=%7B%22esbuild%22%3A%7B%22external%22%3A%5B%22svelte%22%5D%7D%7D&badge=detailed)](https://bundlejs.com/?q=@stainless-code/svelte-layers&config=%7B%22esbuild%22%3A%7B%22external%22%3A%5B%22svelte%22%5D%7D%7D)

## Install

```sh
npm i @stainless-code/svelte-layers
```

`@stainless-code/svelte-layers` is for runes. `@stainless-code/svelte-layers/store` has the same functions as stores, for Svelte 3 and 4.

## A confirm dialog

<!-- example: confirm-dialog/svelte -->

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

<!-- end -->

`{@attach modal}` needs Svelte 5.29. [What to write before that, and the same with stores](https://stainless-code.com/layers/frameworks/svelte).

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

- [Layers in Svelte](https://stainless-code.com/layers/frameworks/svelte): every function of this package
- [Examples](https://stainless-code.com/layers/examples): a form, a drawer, a toast, progress, several steps, unsaved changes
- [Your UI library](https://stainless-code.com/layers/ui): the `<dialog>` element, Base UI, React Aria, Radix, UI SDK
- [All options](https://stainless-code.com/layers/reference/options) and [everything a component receives](https://stainless-code.com/layers/reference/call)
- [Questions and problems](https://stainless-code.com/layers/help)
- [Changelog](https://stainless-code.com/layers/changelog)

For coding agents, the package has a skill in `skills/svelte-layers`, and every page of the site is there as Markdown: [llms.txt](https://stainless-code.com/layers/llms.txt).

Before version 1.0, a minor version can change a name or a behaviour. [What to expect](https://stainless-code.com/layers/concepts/principles#before-version-10).

MIT licence. [Source on GitHub](https://github.com/stainless-code/layers/tree/main/packages/svelte)
