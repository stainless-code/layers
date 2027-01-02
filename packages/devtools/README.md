# @stainless-code/layers-devtools

**A panel for TanStack Devtools that shows every dialog, drawer and toast of Layers.**

A dialog doesn’t go away, and you don’t know what holds it. The panel shows every stack while your app runs: what is open, what waits, what each layer was given, and the last thing that happened.

[![bundle size](https://deno.bundlejs.com/?q=@stainless-code/layers-devtools&config=%7B%22esbuild%22%3A%7B%22external%22%3A%5B%22solid-js%22%5D%7D%7D&badge=detailed)](https://bundlejs.com/?q=@stainless-code/layers-devtools&config=%7B%22esbuild%22%3A%7B%22external%22%3A%5B%22solid-js%22%5D%7D%7D)

In React, install [`@stainless-code/react-layers-devtools`](https://www.npmjs.com/package/@stainless-code/react-layers-devtools). It is one line there.

## Install

<!-- page: guides/inspect#in-every-other-framework -->

```sh
npm i -D @stainless-code/layers-devtools @tanstack/devtools
```

`devtools.ts`:

```ts
import type { LayerClient } from "@stainless-code/layers";
import {
  attachLayerDevtools,
  LayersDevtoolsCore,
} from "@stainless-code/layers-devtools";
import { TanStackDevtoolsCore } from "@tanstack/devtools";

export function showDevtools(client: LayerClient) {
  attachLayerDevtools(client);
  let panel: InstanceType<typeof LayersDevtoolsCore> | undefined;

  const devtools = new TanStackDevtoolsCore({
    plugins: [
      {
        name: "Layers",
        render: (element, props) => {
          panel?.unmount();
          panel = new LayersDevtoolsCore();
          void panel.mount(element, props);
        },
        destroy: () => panel?.unmount(),
      },
    ],
  });
  const place = document.createElement("div");
  document.body.append(place);
  devtools.mount(place);
}
```

Call it once in the browser, with the client that [you give to your app](https://stainless-code.com/layers/guides/open-from-anywhere).

<!-- end -->

## Read on

- [See what is open](https://stainless-code.com/layers/guides/inspect): the buttons of the panel, and how to keep it in a production build
- [What Layers is](https://stainless-code.com/layers/start/introduction)
- [Changelog](https://stainless-code.com/layers/changelog)

Before version 1.0, a minor version can change a name or a behaviour. [What to expect](https://stainless-code.com/layers/concepts/principles#before-version-10).

MIT licence. [Source on GitHub](https://github.com/stainless-code/layers/tree/main/packages/devtools)
