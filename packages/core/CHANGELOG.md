# @stainless-code/layers

## 0.2.5

### Patch Changes

- [#90](https://github.com/stainless-code/layers/pull/90) [`199e77a`](https://github.com/stainless-code/layers/commit/199e77add11c4f5e5c4bb0fe05ccfc06356dfa69) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - A layer that is dismissed while it waits in a serial queue leaves the queue without mounting. While its blockers decide, it does not mount either, and the queue waits for them at its turn. For a handle's `dismiss`, a key means what is on screen and an id means exactly that layer, mounted or waiting. `{ id: undefined }` names nobody in `dismiss`, `update` and `cancelQueued`. `upsert` no longer reuses a layer that is certain to leave.

  An `AppLayer` that is closed or unmounted while it waits leaves the queue too. In React, Preact, Solid and Vue it calls `onResolved(undefined)` when the layer leaves: right away without blockers, once they allow it otherwise, and not at all after a veto. An old open that a blocker held no longer reaches `onResolved` after a newer one.

- [#88](https://github.com/stainless-code/layers/pull/88) [`ea1d530`](https://github.com/stainless-code/layers/commit/ea1d53057e5ca7502b3f0cc4fa2a8c0195ad41f3) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - Layers that are leaving no longer get in the way: `open` goes behind the layers that already wait, a waiting layer mounts only when nothing is leaving any more, and `upsert` and a handle's `dismiss` and `update` skip a layer that was already answered. `upsert` of a waiting key updates that entry instead of adding a second one.

## 0.2.4

### Patch Changes

- [#51](https://github.com/stainless-code/layers/pull/51) [`4d41e57`](https://github.com/stainless-code/layers/commit/4d41e577e4148568644bf6cf1cd1b6d5c44817b6) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - `EndArgs`: omit dismiss/end response when `undefined extends R` (twin of `PayloadArg`). Applies to `call.end`/`dismiss`, stack `dismiss`/`dismissAll`/`cancelQueued`, and handle `dismiss`/`cancelQueued`. **Type tighten:** handle dismiss/cancelQueued are no longer always-optional — bare omit errors when `R` does not admit `undefined`. Adapter skills note void omit.

## 0.2.3

### Patch Changes

- [#29](https://github.com/stainless-code/layers/pull/29) [`de3bd7b`](https://github.com/stainless-code/layers/commit/de3bd7bfced94ce91606388c4cfe921782f949bc) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - Reject non-JSON-safe layer key segments with `LayerKeyError` from `hashKey` (before stringify). Previously `JSON.stringify` could collide `[undefined]` / `[null]` / `[NaN]` as `"[null]"`.

- [#30](https://github.com/stainless-code/layers/pull/30) [`9d804c2`](https://github.com/stainless-code/layers/commit/9d804c20018d021ab6615b5b064801e6feff3edd) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - Add `cancelAll` and `LayerCancelledError`: system teardown (parent-dismiss child drain, layer-group dispose, host disconnect) now **rejects** `open()` instead of resolving `undefined`. User `dismiss` / `dismissAll(response)` still complete with `R`. Narrow with `isLayerCancelledError`. Devtools: **Dismiss all** still calls `dismissAll` (resolves); **Force clear** calls `cancelAll` (rejects).

- [#27](https://github.com/stainless-code/layers/pull/27) [`323be82`](https://github.com/stainless-code/layers/commit/323be82c2a6a7fc575099021a4441e71fec29943) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - Serial stacks: failed `loadFn` occupies the lane by default (`onLoadError: "block"`), fixing leapfrog where a later open could mount while an error layer stayed up. Opt into `onLoadError: "advance"` to remove the failed layer and drain the queue.

## 0.2.2

### Patch Changes

- [#21](https://github.com/stainless-code/layers/pull/21) [`dc1d138`](https://github.com/stainless-code/layers/commit/dc1d138031784ea875304226b73c6824d2dc3eeb) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - Republish with built `dist/` — prior 0.2.x tarballs omitted it (pack ran without build).

## 0.2.1

### Patch Changes

- [#13](https://github.com/stainless-code/layers/pull/13) [`a595180`](https://github.com/stainless-code/layers/commit/a5951806a6a4dbd3cc79a93f08af967721055498) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - Add TanStack Devtools inspector: `subscribeNotify` / `StackNotifyEvent` in core (additive, including `dismissVetoed` on soft-dismiss blocker veto), Solid panel in `@stainless-code/layers-devtools`, React doorbell in `@stainless-code/react-layers-devtools`. First publish of the two Devtools packages; versions align with the monorepo at 0.2.1.

## 0.2.0

### Minor Changes

- [#4](https://github.com/stainless-code/layers/pull/4) [`0cd5770`](https://github.com/stainless-code/layers/commit/0cd577025b6f3709c176f0b764d20310435087a6) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - `cancelQueued` optional `{ id }` now cancels the exact queued instance; omit `id` for first-queued (FIFO) per key.

- [#4](https://github.com/stainless-code/layers/pull/4) [`0cd5770`](https://github.com/stainless-code/layers/commit/0cd577025b6f3709c176f0b764d20310435087a6) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - Wired layer handles (`createLayer` / `useLayer`) and observe-hook reshape (0.x breaking).

  **Migration**

  - `useLayer(key, stack?)` → `useLayerState({ key, stack })` (returns `LayerState[]`, not `LayerState | null`)
  - `useStack(stackId, selector?, compare?)` → `useStack({ stack, select, compare }, client?)`
  - Prefer `useLayer(options).open(payload)` over spreading into `client.open` (bag form still supported)
  - `LayerStack.find` is now topmost same-key (`findLast`); `cancelQueued` stays first-queued FIFO

  Svelte entry names: `createLayer` / `createLayerState` / `createQueuedStack` / `createLayerQueuedState`. Angular: `injectLayer` / `injectLayerState` / `injectQueuedStack` / `injectLayerQueuedState`.
