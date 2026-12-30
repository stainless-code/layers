# @stainless-code/layers

## 0.2.6

### Patch Changes

- [#99](https://github.com/stainless-code/layers/pull/99) [`9b6e7b5`](https://github.com/stainless-code/layers/commit/9b6e7b5e9e3c086ca189210aed0a652397c4b851) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - A layer stays as long as an `AppLayer` shows it, and the last one to let go closes it. Letting go means `open={false}` or an unmount.

  - When two `AppLayer`s show the same layer, closing one of them leaves it to the other. The layer then shows the payload of the one that remains, unless an `update` or an `upsert` has changed it since. And the one that let go no longer gets `onResolved`.
  - When a blocker is asked and an `AppLayer` opens the layer again before it has decided, the layer stays and the question is dropped. So a waiting `upsert` layer appears under React StrictMode, and a reorder or a swap of two `AppLayer`s with the same key no longer loses it. An `AppLayer` that got `open={false}` does not take that back by opening again itself.

  If your app also installs `@stainless-code/layers` itself, update it together with the adapter to get this. With an older core, the adapter works as it did before. If you write an adapter of your own, use `ownerStack` with its `release` and `owns`, and the `owner` option of `LayerStack.open`.

- [#98](https://github.com/stainless-code/layers/pull/98) [`cd05e10`](https://github.com/stainless-code/layers/commit/cd05e10ab339421d97dde842390693d977b42b24) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - A layer that is closed while it enters stays `exiting` until it is removed. The timer of the opening no longer runs on and cuts the closing animation off.

- [#99](https://github.com/stainless-code/layers/pull/99) [`9b6e7b5`](https://github.com/stainless-code/layers/commit/9b6e7b5e9e3c086ca189210aed0a652397c4b851) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - A layer that a listener closes with `{ force: true }` while it opens no longer starts its `loadFn`.

- [#98](https://github.com/stainless-code/layers/pull/98) [`22926af`](https://github.com/stainless-code/layers/commit/22926afa024306a25d99cec528f499bc922432d9) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - `dismissAll()` no longer waits forever for a blocker of a layer that has already left, for example because it was closed by force. The dismissal that had asked the blocker ends too, no further blocker is asked, and a late answer changes nothing.

- [#121](https://github.com/stainless-code/layers/pull/121) [`3e3b48c`](https://github.com/stainless-code/layers/commit/3e3b48ca62c5e3d97a29205bba758cd0de071836) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - `isLayerCancelledError`, `isLayerKeyError` and `isPayloadValidationError` know an error that comes from another copy of the core, for example when an app and its adapter have different versions.

- [#98](https://github.com/stainless-code/layers/pull/98) [`8488efd`](https://github.com/stainless-code/layers/commit/8488efdfdc5eedd0772d161715001bcd2e25694c) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - A handle's `update` reaches a layer that waits in a serial stack, by key and by id. Without an id it does so only if no layer with the key is mounted, not even a leaving one.

- [#98](https://github.com/stainless-code/layers/pull/98) [`0ff1a26`](https://github.com/stainless-code/layers/commit/0ff1a267a2803c5c43bf3ace333d3ade11aabb46) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - `upsert` on a layer whose `loadFn` failed loads again, with the new payload. The layer keeps its id and its place, goes back to `pending`, and the returned promise belongs to the new attempt. An `AppLayer` that opened the layer hears the answer in `onResolved`, once, whoever tried again. `layer.left` resolves when a layer leaves, with its response if it was answered.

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
