# @stainless-code/alpine-layers

<p align="center">
  <img src="https://stainless-code.com/layers/icon.svg" alt="Layers" height="48" />
</p>

**Open a dialog, drawer or toast from any line of your code and await the answer. For Alpine 3.13 and newer.**

```ts
const ok = await confirm.open({ title: "Delete this project?" });
```

The dialog opens, somebody answers, and the next line has the answer. It works from a button, a store, a route or a request.

Layers keeps track of what is open, what waits, and who gets which answer. Your components draw it: with the `<dialog>` element of the browser, with your UI library, or with your own markup.

[![bundle size](https://deno.bundlejs.com/?q=@stainless-code/alpine-layers&config=%7B%22esbuild%22%3A%7B%22external%22%3A%5B%22alpinejs%22%5D%7D%7D&badge=detailed)](https://bundlejs.com/?q=@stainless-code/alpine-layers&config=%7B%22esbuild%22%3A%7B%22external%22%3A%5B%22alpinejs%22%5D%7D%7D)

## Install

```sh
npm i @stainless-code/alpine-layers alpinejs
```

Or without a build: the example below is a whole page.

## A confirm dialog

<!-- example: confirm-dialog/alpine -->

`index.html`:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Delete a project</title>
    <script
      type="module"
      src="https://cdn.jsdelivr.net/npm/@stainless-code/alpine-layers/cdn/+esm"
    ></script>
    <script
      defer
      src="https://cdn.jsdelivr.net/npm/alpinejs@3/dist/cdn.min.js"
    ></script>
    <script>
      document.addEventListener("alpine:init", () => {
        Alpine.data("project", () => ({
          status: "The project is here.",
          async remove() {
            const ok = await this.$layers.open({
              key: ["confirm"],
              payload: { title: "Delete this project?", action: "Delete" },
            });
            this.status = ok
              ? "The project is deleted."
              : "You kept the project.";
          },
        }));
        Alpine.data("modal", () => ({
          init() {
            this.$el.showModal();
          },
          destroy() {
            this.$el.close();
          },
        }));
      });
    </script>
  </head>
  <body x-data="project">
    <button @click="remove">Delete project</button>
    <p role="status" x-text="status"></p>

    <template x-layer-outlet="'default'">
      <dialog
        x-data="modal"
        :aria-label="$layer.payload.title"
        @cancel.prevent="$layer.call.end(false)"
      >
        <h2 x-text="$layer.payload.title"></h2>
        <button @click="$layer.call.end(false)">Keep it</button>
        <button
          @click="$layer.call.end(true)"
          x-text="$layer.payload.action"
        ></button>
      </dialog>
    </template>
  </body>
</html>
```

<!-- end -->

The script of Layers has to stand **before** the one of Alpine. [What each part does](https://stainless-code.com/layers/frameworks/alpine#what-each-part-does).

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

- [Layers in Alpine](https://stainless-code.com/layers/frameworks/alpine): every function of this package
- [Examples](https://stainless-code.com/layers/examples): a form, a drawer, a toast, progress, several steps, unsaved changes
- [Your UI library](https://stainless-code.com/layers/ui): the `<dialog>` element, Base UI, React Aria, Radix, UI SDK
- [All options](https://stainless-code.com/layers/reference/options) and [everything a component receives](https://stainless-code.com/layers/reference/call)
- [Questions and problems](https://stainless-code.com/layers/help)
- [Changelog](https://stainless-code.com/layers/changelog)

For coding agents, the package has a skill in `skills/alpine-layers`, and every page of the site is there as Markdown: [llms.txt](https://stainless-code.com/layers/llms.txt).

Before version 1.0, a minor version can change a name or a behaviour. [What to expect](https://stainless-code.com/layers/concepts/principles#before-version-10).

MIT licence. [Source on GitHub](https://github.com/stainless-code/layers/tree/main/packages/alpine)
