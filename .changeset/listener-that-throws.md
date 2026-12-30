---
"@stainless-code/layers": patch
---

A listener of `stack.subscribe` or `subscribeStacks` that throws no longer breaks Layers for everybody else. `open`, `update`, `dismiss` and `cancelQueued` do their work, and every other listener is called. Before, `open` threw although the layer was there, and the layer could no longer be answered. The error shows up as an uncaught one, a moment later.
