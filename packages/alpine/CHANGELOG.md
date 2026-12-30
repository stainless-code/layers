# @stainless-code/alpine-layers

## 0.2.6

### Patch Changes

- [#110](https://github.com/stainless-code/layers/pull/110) [`83e4537`](https://github.com/stainless-code/layers/commit/83e45377d6caad6dd57a7e624757369549bbec8e) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - The README names a CDN address that works.
- Updated dependencies [[`9b6e7b5`](https://github.com/stainless-code/layers/commit/9b6e7b5e9e3c086ca189210aed0a652397c4b851), [`cd05e10`](https://github.com/stainless-code/layers/commit/cd05e10ab339421d97dde842390693d977b42b24), [`9b6e7b5`](https://github.com/stainless-code/layers/commit/9b6e7b5e9e3c086ca189210aed0a652397c4b851), [`22926af`](https://github.com/stainless-code/layers/commit/22926afa024306a25d99cec528f499bc922432d9), [`3e3b48c`](https://github.com/stainless-code/layers/commit/3e3b48ca62c5e3d97a29205bba758cd0de071836), [`8488efd`](https://github.com/stainless-code/layers/commit/8488efdfdc5eedd0772d161715001bcd2e25694c), [`0ff1a26`](https://github.com/stainless-code/layers/commit/0ff1a267a2803c5c43bf3ace333d3ade11aabb46)]:
  - @stainless-code/layers@0.2.6

## 0.2.5

### Patch Changes

- Updated dependencies [[`199e77a`](https://github.com/stainless-code/layers/commit/199e77add11c4f5e5c4bb0fe05ccfc06356dfa69), [`ea1d530`](https://github.com/stainless-code/layers/commit/ea1d53057e5ca7502b3f0cc4fa2a8c0195ad41f3)]:
  - @stainless-code/layers@0.2.5

## 0.2.4

### Patch Changes

- Updated dependencies [[`4d41e57`](https://github.com/stainless-code/layers/commit/4d41e577e4148568644bf6cf1cd1b6d5c44817b6)]:
  - @stainless-code/layers@0.2.4

## 0.2.3

### Patch Changes

- [#30](https://github.com/stainless-code/layers/pull/30) [`9d804c2`](https://github.com/stainless-code/layers/commit/9d804c20018d021ab6615b5b064801e6feff3edd) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - Add `cancelAll` and `LayerCancelledError`: system teardown (parent-dismiss child drain, layer-group dispose, host disconnect) now **rejects** `open()` instead of resolving `undefined`. User `dismiss` / `dismissAll(response)` still complete with `R`. Narrow with `isLayerCancelledError`. Devtools: **Dismiss all** still calls `dismissAll` (resolves); **Force clear** calls `cancelAll` (rejects).

- Updated dependencies [[`de3bd7b`](https://github.com/stainless-code/layers/commit/de3bd7bfced94ce91606388c4cfe921782f949bc), [`9d804c2`](https://github.com/stainless-code/layers/commit/9d804c20018d021ab6615b5b064801e6feff3edd), [`323be82`](https://github.com/stainless-code/layers/commit/323be82c2a6a7fc575099021a4441e71fec29943)]:
  - @stainless-code/layers@0.2.3

## 0.2.2

### Patch Changes

- [#21](https://github.com/stainless-code/layers/pull/21) [`dc1d138`](https://github.com/stainless-code/layers/commit/dc1d138031784ea875304226b73c6824d2dc3eeb) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - Republish with built `dist/` — prior 0.2.x tarballs omitted it (pack ran without build).

- Updated dependencies [[`dc1d138`](https://github.com/stainless-code/layers/commit/dc1d138031784ea875304226b73c6824d2dc3eeb)]:
  - @stainless-code/layers@0.2.2

## 0.2.1

### Patch Changes

- Updated dependencies [[`a595180`](https://github.com/stainless-code/layers/commit/a5951806a6a4dbd3cc79a93f08af967721055498)]:
  - @stainless-code/layers@0.2.1

## 0.2.0

### Minor Changes

- [#9](https://github.com/stainless-code/layers/pull/9) [`6c890d5`](https://github.com/stainless-code/layers/commit/6c890d5688c984af64e92c3f5ec1293248e1ca15) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - Add `@stainless-code/alpine-layers` — Alpine plugin (`$layers`, `$layer`, `x-layer-outlet`, `Alpine.data('layerStack')`) plus Svelte-shaped JS hooks and CDN bootstrap.

### Patch Changes

- Updated dependencies [[`0cd5770`](https://github.com/stainless-code/layers/commit/0cd577025b6f3709c176f0b764d20310435087a6), [`0cd5770`](https://github.com/stainless-code/layers/commit/0cd577025b6f3709c176f0b764d20310435087a6)]:
  - @stainless-code/layers@0.2.0
