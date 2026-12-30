---
"@stainless-code/lit-layers": patch
---

In Lit, `onResolved` hears an answer that is given in the moment in which `open` turns `false`, for example with `call.end("yes")` and `this.asking = false` in one click handler.
