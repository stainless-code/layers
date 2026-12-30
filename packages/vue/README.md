# @stainless-code/vue-layers

<p align="center">
  <img src="https://stainless-code.com/layers/icon.svg" alt="Layers" height="48" />
</p>

**Open a dialog, drawer or toast from any line of your code and await the answer. For Vue 3.3 and newer.**

```ts
const ok = await confirm.open({ title: "Delete this project?" });
```

The dialog opens, somebody answers, and the next line has the answer. It works from a button, a store, a route or a request.

Layers keeps track of what is open, what waits, and who gets which answer. Your components draw it: with the `<dialog>` element of the browser, with your UI library, or with your own markup.

[![bundle size](https://deno.bundlejs.com/?q=@stainless-code/vue-layers&config=%7B%22esbuild%22%3A%7B%22external%22%3A%5B%22vue%22%5D%7D%7D&badge=detailed)](https://bundlejs.com/?q=@stainless-code/vue-layers&config=%7B%22esbuild%22%3A%7B%22external%22%3A%5B%22vue%22%5D%7D%7D)

## Install

```sh
npm i @stainless-code/vue-layers
```

The core comes along, so this is the only package you need.

## A confirm dialog

<!-- example: confirm-dialog/vue -->

`ConfirmDialog.vue`:

```vue
<script setup lang="ts">
import type { LayerComponentProps } from "@stainless-code/vue-layers";
import { onBeforeUnmount, onMounted, useId, useTemplateRef } from "vue";

import type { Question } from "./confirm";

defineProps<LayerComponentProps<Question, boolean>>();

const dialog = useTemplateRef("dialog");
const title = useId();

onMounted(() => dialog.value?.showModal());
onBeforeUnmount(() => dialog.value?.close());
</script>

<template>
  <dialog
    ref="dialog"
    :aria-labelledby="title"
    @cancel.prevent="call.end(false)"
  >
    <h2 :id="title">{{ payload.title }}</h2>
    <button @click="call.end(false)">Keep it</button>
    <button @click="call.end(true)">{{ payload.action }}</button>
  </dialog>
</template>
```

`confirm.ts`:

```ts
import { layerOptions } from "@stainless-code/vue-layers";

import ConfirmDialog from "./ConfirmDialog.vue";

export interface Question {
  title: string;
  action: string;
}

export const confirm = layerOptions<Question, boolean>({
  key: ["confirm"],
  component: ConfirmDialog,
});
```

`Project.vue`:

```vue
<script setup lang="ts">
import { useLayer } from "@stainless-code/vue-layers";
import { ref } from "vue";

import { confirm } from "./confirm";

const dialog = useLayer(confirm);
const status = ref("The project is here.");

async function remove() {
  const ok = await dialog.open({
    title: "Delete this project?",
    action: "Delete",
  });
  status.value = ok ? "The project is deleted." : "You kept the project.";
}
</script>

<template>
  <button @click="remove">Delete project</button>
  <p role="status">{{ status }}</p>
</template>
```

`App.vue`:

```vue
<script setup lang="ts">
import { provideLayerClient, StackOutlet } from "@stainless-code/vue-layers";

import Project from "./Project.vue";

provideLayerClient();
</script>

<template>
  <Project />
  <StackOutlet />
</template>
```

<!-- end -->

[What each part does](https://stainless-code.com/layers/frameworks/vue#what-each-file-does).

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

- [Layers in Vue](https://stainless-code.com/layers/frameworks/vue): every function of this package
- [Examples](https://stainless-code.com/layers/examples): a form, a drawer, a toast, progress, several steps, unsaved changes
- [Your UI library](https://stainless-code.com/layers/ui): the `<dialog>` element, Base UI, React Aria, Radix
- [All options](https://stainless-code.com/layers/reference/options) and [everything a component receives](https://stainless-code.com/layers/reference/call)
- [Questions and problems](https://stainless-code.com/layers/help)
- [Changelog](https://stainless-code.com/layers/changelog)

For coding agents, the package has a skill in `skills/vue-layers`, and every page of the site is there as Markdown: [llms.txt](https://stainless-code.com/layers/llms.txt).

Before version 1.0, a minor version can change a name or a behaviour. [What to expect](https://stainless-code.com/layers/concepts/principles#before-version-10).

MIT licence. [Source on GitHub](https://github.com/stainless-code/layers/tree/main/packages/vue)
