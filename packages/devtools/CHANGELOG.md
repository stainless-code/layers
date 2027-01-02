# @stainless-code/layers-devtools

## 0.3.2

### Patch Changes

- [#124](https://github.com/stainless-code/layers/pull/124) [`1bc1061`](https://github.com/stainless-code/layers/commit/1bc1061275e09970abe7933c996281ac567fdf70) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - The READMEs, the agent skills and the links on npm lead to the new documentation, and the descriptions on npm say what each package does. Their examples are the tested ones from there, with the same names everywhere.
- Updated dependencies [[`1bc1061`](https://github.com/stainless-code/layers/commit/1bc1061275e09970abe7933c996281ac567fdf70)]:
  - @stainless-code/layers@0.3.2

## 0.3.1

### Patch Changes

- [#147](https://github.com/stainless-code/layers/pull/147) [`c4d36d4`](https://github.com/stainless-code/layers/commit/c4d36d473e3c647e976d119b4139d2c16ebf4d28) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - The Layers panel shows what is open as soon as it appears. Before, it was empty until the next layer opened or closed, because the client was attached before the content of the panel had loaded.

- [#147](https://github.com/stainless-code/layers/pull/147) [`defaff3`](https://github.com/stainless-code/layers/commit/defaff3b2c36d97eeb29167d465e91b0f932e53a) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - `require()` and Jest find the packages. They get the same file as `import`. Jest has to compile ES modules in `node_modules`; the README of the React adapter shows the setting.
- Updated dependencies [[`43b9fe0`](https://github.com/stainless-code/layers/commit/43b9fe0160d7cdb982842d6700e8f83e3b23e3ec), [`defaff3`](https://github.com/stainless-code/layers/commit/defaff3b2c36d97eeb29167d465e91b0f932e53a), [`85d1aa8`](https://github.com/stainless-code/layers/commit/85d1aa85adbd2d47d8076ddd1e8d12d812b601aa), [`b5f9e80`](https://github.com/stainless-code/layers/commit/b5f9e8014144383195d300f4e65d013178578434), [`3174d4e`](https://github.com/stainless-code/layers/commit/3174d4e16802e851e0886ed70ae7f3bd98dd6cda), [`b506178`](https://github.com/stainless-code/layers/commit/b5061780bca9159d1cd1979e934b690a80930186), [`312eafc`](https://github.com/stainless-code/layers/commit/312eafca07f7c74a11646c50536c5413dab0c775)]:
  - @stainless-code/layers@0.3.1

## 0.3.0

### Minor Changes

- [#113](https://github.com/stainless-code/layers/pull/113) [`45c252e`](https://github.com/stainless-code/layers/commit/45c252ed883a8465abcdc7d68e63381e4942198b) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - Goes with Layers 0.3.0. Nothing else changes.

### Patch Changes

- Updated dependencies [[`45c252e`](https://github.com/stainless-code/layers/commit/45c252ed883a8465abcdc7d68e63381e4942198b)]:
  - @stainless-code/layers@0.3.0

## 0.2.7

### Patch Changes

- Updated dependencies [[`9b6e7b5`](https://github.com/stainless-code/layers/commit/9b6e7b5e9e3c086ca189210aed0a652397c4b851), [`cd05e10`](https://github.com/stainless-code/layers/commit/cd05e10ab339421d97dde842390693d977b42b24), [`9b6e7b5`](https://github.com/stainless-code/layers/commit/9b6e7b5e9e3c086ca189210aed0a652397c4b851), [`22926af`](https://github.com/stainless-code/layers/commit/22926afa024306a25d99cec528f499bc922432d9), [`3e3b48c`](https://github.com/stainless-code/layers/commit/3e3b48ca62c5e3d97a29205bba758cd0de071836), [`8488efd`](https://github.com/stainless-code/layers/commit/8488efdfdc5eedd0772d161715001bcd2e25694c), [`0ff1a26`](https://github.com/stainless-code/layers/commit/0ff1a267a2803c5c43bf3ace333d3ade11aabb46)]:
  - @stainless-code/layers@0.2.6

## 0.2.6

### Patch Changes

- [#89](https://github.com/stainless-code/layers/pull/89) [`d2bc2c2`](https://github.com/stainless-code/layers/commit/d2bc2c2a732323d6059c1d3cc2a2f1b4f8a6a3fd) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - Installs `solid-js` 1.9.21, which comes with a `seroval` without the known security problems.

- [#88](https://github.com/stainless-code/layers/pull/88) [`ea1d530`](https://github.com/stainless-code/layers/commit/ea1d53057e5ca7502b3f0cc4fa2a8c0195ad41f3) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - Layers that are leaving no longer get in the way: `open` goes behind the layers that already wait, a waiting layer mounts only when nothing is leaving any more, and `upsert` and a handle's `dismiss` and `update` skip a layer that was already answered. `upsert` of a waiting key updates that entry instead of adding a second one.
- Updated dependencies [[`199e77a`](https://github.com/stainless-code/layers/commit/199e77add11c4f5e5c4bb0fe05ccfc06356dfa69), [`ea1d530`](https://github.com/stainless-code/layers/commit/ea1d53057e5ca7502b3f0cc4fa2a8c0195ad41f3)]:
  - @stainless-code/layers@0.2.5

## 0.2.5

### Patch Changes

- Updated dependencies [[`4d41e57`](https://github.com/stainless-code/layers/commit/4d41e577e4148568644bf6cf1cd1b6d5c44817b6)]:
  - @stainless-code/layers@0.2.4

## 0.2.4

### Patch Changes

- [#30](https://github.com/stainless-code/layers/pull/30) [`9d804c2`](https://github.com/stainless-code/layers/commit/9d804c20018d021ab6615b5b064801e6feff3edd) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - Add `cancelAll` and `LayerCancelledError`: system teardown (parent-dismiss child drain, layer-group dispose, host disconnect) now **rejects** `open()` instead of resolving `undefined`. User `dismiss` / `dismissAll(response)` still complete with `R`. Narrow with `isLayerCancelledError`. Devtools: **Dismiss all** still calls `dismissAll` (resolves); **Force clear** calls `cancelAll` (rejects).

- Updated dependencies [[`de3bd7b`](https://github.com/stainless-code/layers/commit/de3bd7bfced94ce91606388c4cfe921782f949bc), [`9d804c2`](https://github.com/stainless-code/layers/commit/9d804c20018d021ab6615b5b064801e6feff3edd), [`323be82`](https://github.com/stainless-code/layers/commit/323be82c2a6a7fc575099021a4441e71fec29943)]:
  - @stainless-code/layers@0.2.3

## 0.2.3

### Patch Changes

- [#23](https://github.com/stainless-code/layers/pull/23) [`259c859`](https://github.com/stainless-code/layers/commit/259c859f31be59d18005156acc3ed536327625bf) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - Polish Layers DevTools panel branding (docs-aligned tokens/logo, TanStack UI primitives) and follow the host theme; React doorbell defaults to OS `prefers-color-scheme` when the host omits `theme`. Plugin label is "Layers".

## 0.2.2

### Patch Changes

- [#21](https://github.com/stainless-code/layers/pull/21) [`dc1d138`](https://github.com/stainless-code/layers/commit/dc1d138031784ea875304226b73c6824d2dc3eeb) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - Republish with built `dist/` — prior 0.2.x tarballs omitted it (pack ran without build).

- Updated dependencies [[`dc1d138`](https://github.com/stainless-code/layers/commit/dc1d138031784ea875304226b73c6824d2dc3eeb)]:
  - @stainless-code/layers@0.2.2

## 0.2.1

### Patch Changes

- [#13](https://github.com/stainless-code/layers/pull/13) [`a595180`](https://github.com/stainless-code/layers/commit/a5951806a6a4dbd3cc79a93f08af967721055498) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - Add TanStack Devtools inspector: `subscribeNotify` / `StackNotifyEvent` in core (additive, including `dismissVetoed` on soft-dismiss blocker veto), Solid panel in `@stainless-code/layers-devtools`, React doorbell in `@stainless-code/react-layers-devtools`. First publish of the two Devtools packages; versions align with the monorepo at 0.2.1.

- Updated dependencies [[`a595180`](https://github.com/stainless-code/layers/commit/a5951806a6a4dbd3cc79a93f08af967721055498)]:
  - @stainless-code/layers@0.2.1
