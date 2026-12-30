---
"@stainless-code/layers": patch
"@stainless-code/lit-layers": patch
---

In Lit, `onResolved` hears an answer that is given in the moment in which `open` turns `false`, for example with `call.end("yes")` and `this.asking = false` in one click handler.

When a component with an `AppLayer` is moved or hidden while a blocker still decides about an answer, its layer is kept. Before, a second layer opened, and the answer to the first one went unheard.
