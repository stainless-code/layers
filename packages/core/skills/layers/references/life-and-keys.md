# The life of a layer, keys and types

## Phase

<!-- page: concepts/life-of-a-layer#phase -->

| `phase`       | What it means                                | Is it drawn?                     |
| ------------- | -------------------------------------------- | -------------------------------- |
| `"queued"`    | It waits in line                             | No                               |
| `"pending"`   | `loadFn` is at work                          | Yes                              |
| `"active"`    | It is open. Without `loadFn`, it starts here | Yes                              |
| `"error"`     | `loadFn` has failed                          | Yes, so that you can say so      |
| `"dismissed"` | It has its answer and is on its way out      | Yes, until the animation is over |

<!-- end -->

## Transition

<!-- page: concepts/life-of-a-layer#transition -->

| `transition` | What it means                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------- |
| `"entering"` | The first `enteringDelay` milliseconds                                                                     |
| `"settled"`  | It stands still. Without `enteringDelay`, it starts here                                                   |
| `"exiting"`  | The last `exitingDelay` milliseconds. Without one, those who listen hear of it once, and the layer is gone |

The two don’t wait for each other. A layer can still be `"entering"` while its load is `"pending"`, or has already failed.

`call.settle()` ends the movement early, for example [when your animation says that it is done](https://stainless-code.com/layers/guides/animate.md).

<!-- end -->

## When does my code go on?

<!-- page: concepts/life-of-a-layer#when-does-my-code-go-on -->

**With the answer, not with the empty screen.** `await open()` returns the moment `call.end` is accepted. With `exitingDelay: 250`, the dialog slides out while your code already deletes the project.

`call.end` itself returns a promise too, with `true` when the layer closes and `false` when [a blocker](https://stainless-code.com/layers/guides/ask-before-closing.md) said no.

<!-- end -->

## From closing to closed

<!-- page: concepts/life-of-a-layer#from-closing-to-closed -->

1. `call.end(answer)` is called.
2. If there are blockers, `dismissing` is `true` while they decide. After a no, everything is as before.
3. The answer goes to the code that waits. A load that still runs is stopped. [Layers inside](https://stainless-code.com/layers/guides/one-inside-another.md) are cancelled.
4. `phase` is `"dismissed"`, `transition` is `"exiting"`.
5. The layer leaves the stack, and the next one in line appears.

A [cancelled](https://stainless-code.com/layers/guides/close-everything.md) layer skips all of this. It is gone at once, and the code that waits gets an error instead of an answer.

<!-- end -->

## Three names for three things

<!-- page: concepts/keys-and-types#three-names-for-three-things -->

| Name    | Example                   | It says                                                               |
| ------- | ------------------------- | --------------------------------------------------------------------- |
| `stack` | `"toasts"`                | **Where** it lies. Layers on one stack pile up or wait for each other |
| `key`   | `["upload", "photo.jpg"]` | **What** it is. Two layers with the same key are of the same kind     |
| `id`    | made by Layers            | **Which one** it is. Every opened layer has its own                   |

Most of the time you only choose a key. The stack is `"default"`, and you use an `id` when several of the same kind are open and you mean one of them.

<!-- end -->

## When are two keys the same?

<!-- page: concepts/keys-and-types#when-are-two-keys-the-same -->

When they contain the same. `["person", { id: 1, tab: "a" }]` and `["person", { tab: "a", id: 1 }]` are equal, and `["person", 1]` and `["person", "1"]` aren’t.

A key may contain texts, finite numbers, `true`, `false`, `null`, and lists and plain objects of these. Anything else, such as a date, a function or `undefined`, throws a [`LayerKeyError`](https://stainless-code.com/layers/guides/errors.md) at once.

**What does the key decide?**

- `open` doesn’t look at it. Two calls open two layers, with the same key too.
- [`upsert`](https://stainless-code.com/layers/guides/change-what-is-open.md) and `update` find the open layer with it.
- `dismiss` and `cancelQueued` on a handle mean the layers with its key.
- [Kept data](https://stainless-code.com/layers/guides/load-data.md) belongs to it. So if the data depends on an id, put the id into the key.

<!-- end -->

## From the component to the answer

<!-- page: concepts/keys-and-types#from-the-component-to-the-answer -->

```tsx
function AskName({
  call,
  payload,
}: LayerComponentProps<{ start: string }, string | undefined>) {
  // …
}

export const askName = layerOptions({ key: ["ask-name"], component: AskName });

const name = await dialog.open({ start: "Ada" });
//    string | undefined
```

The first type is the payload, the second is the answer. You write them once, in the component. From then on:

- `open` asks for the right payload, and gives back the right answer.
- `call.end` in the component takes only that answer.
- `client.open({ ...askName, payload })` knows them too, because they travel with the key.

The third type is the error of `loadFn`, the fourth its data: `LayerComponentProps<P, R, E, D>`.

<!-- end -->

## When may I leave something out?

<!-- page: concepts/keys-and-types#when-may-i-leave-something-out -->

When the type allows `undefined`. With `string | undefined`, `call.end()` is fine. With `boolean`, you have to pass one, and your editor says so. `LayerComponentProps<Question>` without a second type means that the dialog answers nothing, and `call.end()` is all.

For a layer that needs nothing, the first type is `void`. Then `open()` is all, too.

<!-- end -->

## When do the options name the types?

<!-- page: concepts/keys-and-types#when-do-the-options-name-the-types -->

`layerOptions<Question, boolean>({ … })` takes the same types, in the same order. You need it where the options can’t learn them from a component:

- **In Svelte and Alpine,** because the options don’t know the component there.
- **Without a `component` in the options,** because you [draw the layer yourself](https://stainless-code.com/layers/guides/draw-it-yourself.md) or [without a framework](https://stainless-code.com/layers/frameworks/your-own.md).

**TypeScript says `TS7022` or `TS7023`?** Then a component uses its own handle, such as `useLayer(confirm)` inside of `ConfirmDialog`, and returns something that depends on it. Write what it returns: `: ReactNode` in React, `: VNode | null` in Preact. That is needed inside of `memo`, `forwardRef` and Vue’s `defineComponent`, and up to TypeScript 5.4 for every function.

If nobody names the answer, a handle says `unknown`, and your editor makes you check it. `client.open` says `void` then. Name the types in one place only: TypeScript doesn’t compare the two.

<!-- end -->

## One type for all errors

<!-- page: concepts/keys-and-types#one-type-for-all-errors -->

`error` in your components is an `Error`. If your app has a class of its own, say it once:

```ts
declare module "@stainless-code/layers" {
  interface Register {
    defaultError: AppError;
  }
}
```

<!-- end -->
