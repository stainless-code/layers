---
"@stainless-code/layers": patch
"@stainless-code/react-layers": patch
"@stainless-code/preact-layers": patch
"@stainless-code/solid-layers": patch
"@stainless-code/vue-layers": patch
"@stainless-code/lit-layers": patch
---

A layer stays as long as an `AppLayer` shows it, and the last one to let go closes it. When one opens the layer again before blockers have decided, the layer stays. So a waiting `upsert` layer with a blocker appears under React StrictMode, and a swap of two `AppLayer`s with the same key or a reorder no longer loses it. New: when two `AppLayer`s show the same layer, closing one of them leaves it to the other.

If your app also installs `@stainless-code/layers` itself, update it together with the adapter. Adapters have `release`, `owns` and the `owner` option of `LayerStack.open` for this.
