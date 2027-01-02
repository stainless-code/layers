# @stainless-code/react-layers-devtools

## 0.3.2

### Patch Changes

- [#124](https://github.com/stainless-code/layers/pull/124) [`1bc1061`](https://github.com/stainless-code/layers/commit/1bc1061275e09970abe7933c996281ac567fdf70) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - The READMEs, the agent skills and the links on npm lead to the new documentation, and the descriptions on npm say what each package does. Their examples are the tested ones from there, with the same names everywhere.
- Updated dependencies [[`1bc1061`](https://github.com/stainless-code/layers/commit/1bc1061275e09970abe7933c996281ac567fdf70)]:
  - @stainless-code/react-layers@0.3.2
  - @stainless-code/layers-devtools@0.3.2

## 0.3.1

### Patch Changes

- [#147](https://github.com/stainless-code/layers/pull/147) [`c4d36d4`](https://github.com/stainless-code/layers/commit/c4d36d473e3c647e976d119b4139d2c16ebf4d28) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - The Layers panel shows what is open as soon as it appears. Before, it was empty until the next layer opened or closed, because the client was attached before the content of the panel had loaded.

- [#147](https://github.com/stainless-code/layers/pull/147) [`defaff3`](https://github.com/stainless-code/layers/commit/defaff3b2c36d97eeb29167d465e91b0f932e53a) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - `require()` and Jest find the packages. They get the same file as `import`. Jest has to compile ES modules in `node_modules`; the README of the React adapter shows the setting.
- Updated dependencies [[`c4d36d4`](https://github.com/stainless-code/layers/commit/c4d36d473e3c647e976d119b4139d2c16ebf4d28), [`defaff3`](https://github.com/stainless-code/layers/commit/defaff3b2c36d97eeb29167d465e91b0f932e53a), [`3174d4e`](https://github.com/stainless-code/layers/commit/3174d4e16802e851e0886ed70ae7f3bd98dd6cda), [`312eafc`](https://github.com/stainless-code/layers/commit/312eafca07f7c74a11646c50536c5413dab0c775)]:
  - @stainless-code/layers-devtools@0.3.1
  - @stainless-code/react-layers@0.3.1

## 0.3.0

### Minor Changes

- [#113](https://github.com/stainless-code/layers/pull/113) [`45c252e`](https://github.com/stainless-code/layers/commit/45c252ed883a8465abcdc7d68e63381e4942198b) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - Goes with Layers 0.3.0. Nothing else changes.

### Patch Changes

- Updated dependencies [[`45c252e`](https://github.com/stainless-code/layers/commit/45c252ed883a8465abcdc7d68e63381e4942198b), [`45c252e`](https://github.com/stainless-code/layers/commit/45c252ed883a8465abcdc7d68e63381e4942198b)]:
  - @stainless-code/react-layers@0.3.0
  - @stainless-code/layers-devtools@0.3.0

## 0.2.7

### Patch Changes

- Updated dependencies [[`9b6e7b5`](https://github.com/stainless-code/layers/commit/9b6e7b5e9e3c086ca189210aed0a652397c4b851), [`3178561`](https://github.com/stainless-code/layers/commit/3178561daa2db380725769c5d412bfab517ea224), [`0ff1a26`](https://github.com/stainless-code/layers/commit/0ff1a267a2803c5c43bf3ace333d3ade11aabb46)]:
  - @stainless-code/react-layers@0.2.6
  - @stainless-code/layers-devtools@0.2.7

## 0.2.6

### Patch Changes

- Updated dependencies [[`ea1d530`](https://github.com/stainless-code/layers/commit/ea1d53057e5ca7502b3f0cc4fa2a8c0195ad41f3), [`d2bc2c2`](https://github.com/stainless-code/layers/commit/d2bc2c2a732323d6059c1d3cc2a2f1b4f8a6a3fd), [`199e77a`](https://github.com/stainless-code/layers/commit/199e77add11c4f5e5c4bb0fe05ccfc06356dfa69), [`ea1d530`](https://github.com/stainless-code/layers/commit/ea1d53057e5ca7502b3f0cc4fa2a8c0195ad41f3)]:
  - @stainless-code/react-layers@0.2.5
  - @stainless-code/layers-devtools@0.2.6

## 0.2.5

### Patch Changes

- Updated dependencies []:
  - @stainless-code/layers-devtools@0.2.5
  - @stainless-code/react-layers@0.2.4

## 0.2.4

### Patch Changes

- Updated dependencies [[`9d804c2`](https://github.com/stainless-code/layers/commit/9d804c20018d021ab6615b5b064801e6feff3edd)]:
  - @stainless-code/react-layers@0.2.3
  - @stainless-code/layers-devtools@0.2.4

## 0.2.3

### Patch Changes

- [#23](https://github.com/stainless-code/layers/pull/23) [`259c859`](https://github.com/stainless-code/layers/commit/259c859f31be59d18005156acc3ed536327625bf) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - Polish Layers DevTools panel branding (docs-aligned tokens/logo, TanStack UI primitives) and follow the host theme; React doorbell defaults to OS `prefers-color-scheme` when the host omits `theme`. Plugin label is "Layers".

- Updated dependencies [[`259c859`](https://github.com/stainless-code/layers/commit/259c859f31be59d18005156acc3ed536327625bf)]:
  - @stainless-code/layers-devtools@0.2.3

## 0.2.2

### Patch Changes

- [#21](https://github.com/stainless-code/layers/pull/21) [`dc1d138`](https://github.com/stainless-code/layers/commit/dc1d138031784ea875304226b73c6824d2dc3eeb) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - Republish with built `dist/` — prior 0.2.x tarballs omitted it (pack ran without build).

- Updated dependencies [[`dc1d138`](https://github.com/stainless-code/layers/commit/dc1d138031784ea875304226b73c6824d2dc3eeb)]:
  - @stainless-code/layers-devtools@0.2.2
  - @stainless-code/react-layers@0.2.2

## 0.2.1

### Patch Changes

- [#13](https://github.com/stainless-code/layers/pull/13) [`a595180`](https://github.com/stainless-code/layers/commit/a5951806a6a4dbd3cc79a93f08af967721055498) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - Add TanStack Devtools inspector: `subscribeNotify` / `StackNotifyEvent` in core (additive, including `dismissVetoed` on soft-dismiss blocker veto), Solid panel in `@stainless-code/layers-devtools`, React doorbell in `@stainless-code/react-layers-devtools`. First publish of the two Devtools packages; versions align with the monorepo at 0.2.1.

- Updated dependencies [[`a595180`](https://github.com/stainless-code/layers/commit/a5951806a6a4dbd3cc79a93f08af967721055498)]:
  - @stainless-code/layers-devtools@0.2.1
  - @stainless-code/react-layers@0.2.1
