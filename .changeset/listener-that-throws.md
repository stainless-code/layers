---
"@stainless-code/layers": patch
---

A listener of `stack.subscribe` or `subscribeStacks` that throws no longer breaks Layers for everybody else. `open`, `update`, `dismiss` and `cancelQueued` do their work, and every other listener is called. Before, `open` threw although the layer was there, and the layer could no longer be answered. A page reports the error like any uncaught one, for example to `window.onerror`. Elsewhere it goes to `console.error`, so it never ends a server, also if the listener is `async`.
