---
"@stainless-code/layers": patch
"@stainless-code/react-layers": patch
"@stainless-code/preact-layers": patch
"@stainless-code/solid-layers": patch
"@stainless-code/vue-layers": patch
"@stainless-code/lit-layers": patch
---

`upsert` on a layer whose `loadFn` failed loads again, with the new payload. The layer keeps its id and its place, goes back to `pending`, and the returned promise belongs to the new attempt. An `AppLayer` that opened the layer hears the answer in `onResolved`, once, whoever tried again. `layer.left` resolves when a layer leaves, with its response if it was answered.
