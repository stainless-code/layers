# @stainless-code/layers

## 0.3.2

### Patch Changes

- [#124](https://github.com/stainless-code/layers/pull/124) [`1bc1061`](https://github.com/stainless-code/layers/commit/1bc1061275e09970abe7933c996281ac567fdf70) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - The READMEs, the agent skills and the links on npm lead to the new documentation, and the descriptions on npm say what each package does. Their examples are the tested ones from there, with the same names everywhere.

## 0.3.1

### Patch Changes

- [#147](https://github.com/stainless-code/layers/pull/147) [`43b9fe0`](https://github.com/stainless-code/layers/commit/43b9fe0160d7cdb982842d6700e8f83e3b23e3ec) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - An `async` function for `validate` is refused like an async schema: `open` rejects with an error that says so. Before, the dialog appeared unchecked, with a Promise as its payload, and a rejected check ended up as an unhandled rejection.

  With arktype, a wrong payload is refused now. Its schemas are functions, and Layers took them for a plain function, so `validate` checked nothing.

- [#147](https://github.com/stainless-code/layers/pull/147) [`defaff3`](https://github.com/stainless-code/layers/commit/defaff3b2c36d97eeb29167d465e91b0f932e53a) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - `require()` and Jest find the packages. They get the same file as `import`. Jest has to compile ES modules in `node_modules`; the README of the React adapter shows the setting.

- [#147](https://github.com/stainless-code/layers/pull/147) [`85d1aa8`](https://github.com/stainless-code/layers/commit/85d1aa85adbd2d47d8076ddd1e8d12d812b601aa) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - `group.open` after the parent layer has gone ends at once with a `LayerCancelledError` (`parentDismiss`), like a child whose parent goes. Before, nothing drew the new layer and its promise never ended, for example when a handler waited for something while the outer dialog was closed.

- [#147](https://github.com/stainless-code/layers/pull/147) [`b5f9e80`](https://github.com/stainless-code/layers/commit/b5f9e8014144383195d300f4e65d013178578434) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - A listener of `stack.subscribe` or `subscribeStacks` that throws no longer breaks Layers for everybody else. `open`, `update`, `dismiss` and `cancelQueued` do their work, and every other listener is called. Before, `open` threw although the layer was there, and the layer could no longer be answered. A page reports the error like any uncaught one, for example to `window.onerror`. Elsewhere it goes to `console.error`, so it never ends a server, also if the listener is `async`.

- [#147](https://github.com/stainless-code/layers/pull/147) [`3174d4e`](https://github.com/stainless-code/layers/commit/3174d4e16802e851e0886ed70ae7f3bd98dd6cda) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - During development, a warning says when nothing shows a stack, for example because the outlet is missing or its name is mistyped. Before, `open()` waited without a word.

  ```text
  [layers] Nothing shows the stack "confirm", so nobody can answer the layer ["confirm"]. Is an outlet for this stack on the page? Other stacks in use: "confrim". If an outlet comes later, or you draw it yourself without its `call`, ignore this.
  ```

  It comes once per stack, a second after the layer was opened, and never for a stack that has shown a layer before or that somebody reads as a whole, for example with `useStack()`. Nothing else changes, and nothing of it is left in a production build. An app with its own core and an adapter up to 0.3.0 can get it although an outlet is there; update both together.

- [#147](https://github.com/stainless-code/layers/pull/147) [`b506178`](https://github.com/stainless-code/layers/commit/b5061780bca9159d1cd1979e934b690a80930186) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - A blocker is asked once, also if a listener of `stack.subscribe` or `subscribeNotify` closes the layer while it is told of `dismissing`. Before, that started a second question, and a "yes" to one closed the layer although the other got a "no". A blocker that closes its layer itself is not asked again for that.

- [#147](https://github.com/stainless-code/layers/pull/147) [`312eafc`](https://github.com/stainless-code/layers/commit/312eafca07f7c74a11646c50536c5413dab0c775) Thanks [@SutuSebastian](https://github.com/SutuSebastian)! - An `AppLayer` that unmounts and mounts again while a blocker still decides about an answer gets the same layer back, and hears that answer. That happens when React hides and shows it, or when a Lit host moves in the page. Before, a second layer opened next to the first one, and the answer went unheard.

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
