---
"@stainless-code/layers": patch
"@stainless-code/react-layers": patch
"@stainless-code/preact-layers": patch
"@stainless-code/solid-layers": patch
"@stainless-code/vue-layers": patch
"@stainless-code/lit-layers": patch
---

A layer stays as long as an `AppLayer` shows it, and the last one to let go closes it. Letting go means `open={false}` or an unmount.

- When two `AppLayer`s show the same layer, closing one of them leaves it to the other. The layer then shows the payload of the one that remains, unless an `update` or an `upsert` has changed it since. And the one that let go no longer gets `onResolved`.
- When a blocker is asked and an `AppLayer` opens the layer again before it has decided, the layer stays and the question is dropped. So a waiting `upsert` layer appears under React StrictMode, and a reorder or a swap of two `AppLayer`s with the same key no longer loses it. An `AppLayer` that got `open={false}` does not take that back by opening again itself.

If your app also installs `@stainless-code/layers` itself, update it together with the adapter to get this. With an older core, the adapter works as it did before. If you write an adapter of your own, use `ownerStack` with its `release` and `owns`, and the `owner` option of `LayerStack.open`.
