# @stainless-code/solid-layers

## 0.3.2

### Patch Changes

- [#124](https://github.com/stainless-code/layers/pull/124) [`1bc1061`](https://github.com/stainless-code/layers/commit/1bc1061275e09970abe7933c996281ac567fdf70) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - The READMEs, the agent skills and the links on npm lead to the new documentation, and the descriptions on npm say what each package does. Their examples are the tested ones from there, with the same names everywhere.
- Updated dependencies [[`1bc1061`](https://github.com/stainless-code/layers/commit/1bc1061275e09970abe7933c996281ac567fdf70)]:
  - @stainless-code/layers@0.3.2

## 0.3.1

### Patch Changes

- [#147](https://github.com/stainless-code/layers/pull/147) [`defaff3`](https://github.com/stainless-code/layers/commit/defaff3b2c36d97eeb29167d465e91b0f932e53a) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - `require()` and Jest find the packages. They get the same file as `import`. Jest has to compile ES modules in `node_modules`; the README of the React adapter shows the setting.

- [#147](https://github.com/stainless-code/layers/pull/147) [`3174d4e`](https://github.com/stainless-code/layers/commit/3174d4e16802e851e0886ed70ae7f3bd98dd6cda) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - During development, a warning says when nothing shows a stack, for example because the outlet is missing or its name is mistyped. Before, `open()` waited without a word.

  ```text
  [layers] Nothing shows the stack "confirm", so nobody can answer the layer ["confirm"]. Is an outlet for this stack on the page? Other stacks in use: "confrim". If an outlet comes later, or you draw it yourself without its `call`, ignore this.
  ```

  It comes once per stack, a second after the layer was opened, and never for a stack that has shown a layer before or that somebody reads as a whole, for example with `useStack()`. Nothing else changes, and nothing of it is left in a production build. An app with its own core and an adapter up to 0.3.0 can get it although an outlet is there; update both together.

- [#147](https://github.com/stainless-code/layers/pull/147) [`312eafc`](https://github.com/stainless-code/layers/commit/312eafca07f7c74a11646c50536c5413dab0c775) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - An `AppLayer` that unmounts and mounts again while a blocker still decides about an answer gets the same layer back, and hears that answer. That happens when React hides and shows it, or when a Lit host moves in the page. Before, a second layer opened next to the first one, and the answer went unheard.

- [#147](https://github.com/stainless-code/layers/pull/147) [`7cbb813`](https://github.com/stainless-code/layers/commit/7cbb813c16863836b408591b9af83140ffefe7e9) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - **Security, if you render Solid on a server:** a visitor could get to see a dialog of another visitor. `createStackHook()` without a `client` made one client for the whole server, so a layer that was opened while the page was rendered could end up in the page of somebody else. On a server, every `StackProvider` now makes its own client. In the browser, nothing changes.

  A client that you make in a module yourself is still shared by all visitors of a server. Make it inside your `App` there, so that each page gets its own.

- Updated dependencies [[`43b9fe0`](https://github.com/stainless-code/layers/commit/43b9fe0160d7cdb982842d6700e8f83e3b23e3ec), [`defaff3`](https://github.com/stainless-code/layers/commit/defaff3b2c36d97eeb29167d465e91b0f932e53a), [`85d1aa8`](https://github.com/stainless-code/layers/commit/85d1aa85adbd2d47d8076ddd1e8d12d812b601aa), [`b5f9e80`](https://github.com/stainless-code/layers/commit/b5f9e8014144383195d300f4e65d013178578434), [`3174d4e`](https://github.com/stainless-code/layers/commit/3174d4e16802e851e0886ed70ae7f3bd98dd6cda), [`b506178`](https://github.com/stainless-code/layers/commit/b5061780bca9159d1cd1979e934b690a80930186), [`312eafc`](https://github.com/stainless-code/layers/commit/312eafca07f7c74a11646c50536c5413dab0c775)]:
  - @stainless-code/layers@0.3.1

## 0.3.0

### Minor Changes

- [#113](https://github.com/stainless-code/layers/pull/113) [`45c252e`](https://github.com/stainless-code/layers/commit/45c252ed883a8465abcdc7d68e63381e4942198b) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - `createLayer`, `useLayer` and `injectLayer` know the type of the answer now. Until now it was `unknown`, whatever you wrote in `layerOptions`. Nothing changes at runtime.

  ```ts
  const filePicker = layerOptions<Props, File | undefined>({ key: ["file"] });
  const picker = useLayer(filePicker);

  // before: `unknown`, so you had to cast
  const file = (await picker.open(props)) as File;
  upload(file.name); // crashes when the user closes the dialog, and the editor said nothing

  // after: `File | undefined`, and the editor asks for the check
  const file = await picker.open(props);
  if (file) upload(file.name);
  ```

  You don't have to write the types twice. `layerOptions` takes the payload and the answer from the component:

  ```tsx
  function Confirm(props: LayerComponentProps<{ title: string }, boolean>) { … }

  const confirm = layerOptions({ key: ["confirm"], component: Confirm });
  const ok = await useLayer(confirm).open({ title: "Remove?" }); // boolean
  ```

  This works for components of React, Preact, Solid and Vue, and for the classes of Lit and Angular. `loadFn` gets the payload of the component too. If nobody names the answer or the payload, it stays `unknown`. A component with `LayerComponentProps<Props>` has no answer, so there it is `void`.

  If a component uses its own handle and returns something that depends on it, TypeScript may report an implicit `any` (TS7022, TS7023). That happens with a function up to TypeScript 5.4, and with `memo`, `forwardRef` or Vue's `defineComponent` in every version. Give the function a return type:

  ```tsx
  const Confirm = memo(function Confirm(props: Props): ReactNode { … });
  ```

  A cast to a type that fits the answer still compiles, so you can remove your casts later. But only without the cast does the editor show you a line like the one above.

  TypeScript may point at these lines in your app:

  **1. `dismiss` and `cancelQueued` need an answer, unless it may be `undefined`**

  ```tsx
  // before
  confirm.dismiss();
  <button onClick={toast.dismiss} />;

  // after
  confirm.dismiss(false);
  <button onClick={() => toast.dismiss()} />;
  ```

  The second one was a bug: the click event became the answer.

  **2. A payload that does not fit the component**

  It was `unknown`, so nobody noticed a missing, misspelled or extra field, a `string | undefined` where the component wants a `string`, an extra key in `update`, or `client.open` without a payload.

  ```ts
  // before
  confirm.open({ titel: "Remove?" });

  // after
  confirm.open({ title: "Remove?" });
  ```

  A payload that may be `undefined` can be left out now: `open()`.

  **3. `onResolved` of an `AppLayer` may get `undefined`** (React, Preact, Solid, Vue, Lit)

  It always did when the layer closed without an answer, for example after `open={false}`.

  ```tsx
  // before
  <AppLayer onResolved={(ok: boolean) => save(ok)} … />

  // after
  <AppLayer onResolved={(ok) => ok !== undefined && save(ok)} … />
  ```

  In Lit, `AppLayer` from `createStackHook` now takes typed options at all, and `onResolved` gets the type of the answer.

  **4. `layerOptions` takes no `rootProps`**

  They were never read. Pass them to the outlet or the app host.

  ```tsx
  // before
  const confirm = layerOptions<Props, boolean>({
    key: ["confirm"],
    rootProps: { theme: "dark" },
  });
  <StackOutlet stack="confirm" />;

  // after
  const confirm = layerOptions<Props, boolean>({ key: ["confirm"] });
  <StackOutlet stack="confirm" rootProps={{ theme: "dark" }} />;
  ```

  **5. Types that you wrote by hand**

  The answer has to be the same in types of your own, like `LayerHandle<Props, unknown, …>` or `{ dismiss: () => … }`, in a wrapper that passes on `onResolved`, in one variable for handles of different options, and in a function that returns `client.open(…)` as `Promise<void>` although the component names an answer.

  If your app also installs `@stainless-code/layers` itself, update it together with the adapter. Otherwise TypeScript sees two different `LayerClient`s.

### Patch Changes

- Updated dependencies [[`45c252e`](https://github.com/stainless-code/layers/commit/45c252ed883a8465abcdc7d68e63381e4942198b)]:
  - @stainless-code/layers@0.3.0

## 0.2.6

### Patch Changes

- [#99](https://github.com/stainless-code/layers/pull/99) [`9b6e7b5`](https://github.com/stainless-code/layers/commit/9b6e7b5e9e3c086ca189210aed0a652397c4b851) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - A layer stays as long as an `AppLayer` shows it, and the last one to let go closes it. Letting go means `open={false}` or an unmount.

  - When two `AppLayer`s show the same layer, closing one of them leaves it to the other. The layer then shows the payload of the one that remains, unless an `update` or an `upsert` has changed it since. And the one that let go no longer gets `onResolved`.
  - When a blocker is asked and an `AppLayer` opens the layer again before it has decided, the layer stays and the question is dropped. So a waiting `upsert` layer appears under React StrictMode, and a reorder or a swap of two `AppLayer`s with the same key no longer loses it. An `AppLayer` that got `open={false}` does not take that back by opening again itself.

  If your app also installs `@stainless-code/layers` itself, update it together with the adapter to get this. With an older core, the adapter works as it did before. If you write an adapter of your own, use `ownerStack` with its `release` and `owns`, and the `owner` option of `LayerStack.open`.

- [#111](https://github.com/stainless-code/layers/pull/111) [`6c32647`](https://github.com/stainless-code/layers/commit/6c326472c8ba05060ac240674c8153989a6d8cb2) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - Installing with Solid 2 now warns or stops, depending on your package manager. Before, it installed silently and the app did not build. Solid 1.6 and newer work as before (`peerDependencies`: `solid-js` `^1.6.0`); support for Solid 2 comes separately.

- [#107](https://github.com/stainless-code/layers/pull/107) [`15cae68`](https://github.com/stainless-code/layers/commit/15cae68d33a88e59bfdd94b1eaff8791b55af424) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - An `AppLayer` that was answered stays closed when a signal changes that its `loadFn` or `validate`, or a subscriber of the stack, has read. Only a new value of `open` opens and closes it, also when it is computed, like `open={count() > 0}`.

- [#98](https://github.com/stainless-code/layers/pull/98) [`0ff1a26`](https://github.com/stainless-code/layers/commit/0ff1a267a2803c5c43bf3ace333d3ade11aabb46) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - `upsert` on a layer whose `loadFn` failed loads again, with the new payload. The layer keeps its id and its place, goes back to `pending`, and the returned promise belongs to the new attempt. An `AppLayer` that opened the layer hears the answer in `onResolved`, once, whoever tried again. `layer.left` resolves when a layer leaves, with its response if it was answered.
- Updated dependencies [[`9b6e7b5`](https://github.com/stainless-code/layers/commit/9b6e7b5e9e3c086ca189210aed0a652397c4b851), [`cd05e10`](https://github.com/stainless-code/layers/commit/cd05e10ab339421d97dde842390693d977b42b24), [`9b6e7b5`](https://github.com/stainless-code/layers/commit/9b6e7b5e9e3c086ca189210aed0a652397c4b851), [`22926af`](https://github.com/stainless-code/layers/commit/22926afa024306a25d99cec528f499bc922432d9), [`3e3b48c`](https://github.com/stainless-code/layers/commit/3e3b48ca62c5e3d97a29205bba758cd0de071836), [`8488efd`](https://github.com/stainless-code/layers/commit/8488efdfdc5eedd0772d161715001bcd2e25694c), [`0ff1a26`](https://github.com/stainless-code/layers/commit/0ff1a267a2803c5c43bf3ace333d3ade11aabb46)]:
  - @stainless-code/layers@0.2.6

## 0.2.5

### Patch Changes

- [#88](https://github.com/stainless-code/layers/pull/88) [`ea1d530`](https://github.com/stainless-code/layers/commit/ea1d53057e5ca7502b3f0cc4fa2a8c0195ad41f3) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - `AppLayer` closes only its own layer, stays in control after a quick close and reopen, and no longer leaves an unhandled rejection behind when it is cancelled. Errors from `loadFn` and `validate` are still reported.

- [#90](https://github.com/stainless-code/layers/pull/90) [`199e77a`](https://github.com/stainless-code/layers/commit/199e77add11c4f5e5c4bb0fe05ccfc06356dfa69) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - A layer that is dismissed while it waits in a serial queue leaves the queue without mounting. While its blockers decide, it does not mount either, and the queue waits for them at its turn. For a handle's `dismiss`, a key means what is on screen and an id means exactly that layer, mounted or waiting. `{ id: undefined }` names nobody in `dismiss`, `update` and `cancelQueued`. `upsert` no longer reuses a layer that is certain to leave.

  An `AppLayer` that is closed or unmounted while it waits leaves the queue too. In React, Preact, Solid and Vue it calls `onResolved(undefined)` when the layer leaves: right away without blockers, once they allow it otherwise, and not at all after a veto. An old open that a blocker held no longer reaches `onResolved` after a newer one.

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

- [#4](https://github.com/stainless-code/layers/pull/4) [`0cd5770`](https://github.com/stainless-code/layers/commit/0cd577025b6f3709c176f0b764d20310435087a6) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - Wired layer handles (`createLayer` / `useLayer`) and observe-hook reshape (0.x breaking).

  **Migration**

  - `useLayer(key, stack?)` → `useLayerState({ key, stack })` (returns `LayerState[]`, not `LayerState | null`)
  - `useStack(stackId, selector?, compare?)` → `useStack({ stack, select, compare }, client?)`
  - Prefer `useLayer(options).open(payload)` over spreading into `client.open` (bag form still supported)
  - `LayerStack.find` is now topmost same-key (`findLast`); `cancelQueued` stays first-queued FIFO

  Svelte entry names: `createLayer` / `createLayerState` / `createQueuedStack` / `createLayerQueuedState`. Angular: `injectLayer` / `injectLayerState` / `injectQueuedStack` / `injectLayerQueuedState`.

### Patch Changes

- Updated dependencies [[`0cd5770`](https://github.com/stainless-code/layers/commit/0cd577025b6f3709c176f0b764d20310435087a6), [`0cd5770`](https://github.com/stainless-code/layers/commit/0cd577025b6f3709c176f0b764d20310435087a6)]:
  - @stainless-code/layers@0.2.0
