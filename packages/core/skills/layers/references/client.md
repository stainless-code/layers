# Stacks and the client

## Stack

<!-- page: reference/client#stack -->

From `handle.stack`, or `client.getStack("toasts")`.

| Function                       | What it does                                                                        |
| ------------------------------ | ----------------------------------------------------------------------------------- |
| `getSnapshot()`                | What is open, from the bottom to the top                                            |
| `getQueuedSnapshot()`          | What waits, the next one first                                                      |
| `subscribe(listener)`          | Calls you after each change. Returns the function that ends it                      |
| `dismissAll(answer, { mode })` | Closes the whole stack, and answers with this. Without an answer, it is `undefined` |
| `cancelAll({ reason })`        | Cancels the whole stack. Everybody who waits gets an error                          |
| `addBlocker(ask)`              | Asks before any of its layers closes                                                |
| `find(key)`                    | The layer on top with this key, or `undefined`                                      |
| `getLayer(id)`                 | The layer with this `id`, or `undefined`                                            |

`id` is the name of the stack, and `options` are [its options](https://stainless-code.com/layers/reference/options.md). `size` is how many listen to it.

A stack can also do for one layer what a handle does: `open(options)`, `dismiss(layer, answer, { force })`, `update(layer, patch)`, `cancelQueued(key, answer, { id })`, `setRunning(layer, isRunning)` and `settle(layer)`. `open` returns the layer here, and not the promise.

<!-- end -->

## Client

<!-- page: reference/client#client -->

```ts
const client = new LayerClient();
```

This client in a file is for the browser. [On a server](https://stainless-code.com/layers/guides/server.md), all visitors would share it.

| Function                              | What it does                                                           |
| ------------------------------------- | ---------------------------------------------------------------------- |
| `open(options)`                       | Opens a layer without a handle: `client.open({ ...confirm, payload })` |
| `dismissAll(stack, answer, { mode })` | As above, for the stack with this name                                 |
| `cancelAll(stack, { reason })`        | As above, for the stack with this name                                 |
| `getStack(name)`                      | The stack with this name. If there is none, it is made                 |
| `ensureStack(name, options)`          | The same, with options. They count only when it is made                |
| `getStackIds()`                       | The names of all stacks                                                |

Without a name, it is the stack `"default"`.

**For tools,** such as [the panel](https://stainless-code.com/layers/guides/inspect.md):

| Function                         | What it does                                                 |
| -------------------------------- | ------------------------------------------------------------ |
| `subscribeNotify(listener)`      | Calls you after each change on any stack, with what happened |
| `seedNotify(stack)`              | Sends the present state once, for somebody who came late     |
| `subscribeStacks(listener)`      | Calls you when a new stack is made                           |
| `bindChildStack(layerId, stack)` | Cancels a stack when a layer goes. `useLayerGroup` uses it   |

<!-- end -->

## Entries of the lists

<!-- page: reference/client#entries-of-the-lists -->

`getSnapshot`, `useStack` and the others give you a `LayerState` for each layer: `id`, `key`, `payload`, `data`, `error`, `response`, `phase`, `transition`, `dismissing`, `actionStatus`, `ended`, `index` and `stackSize`. They are [what a component receives](https://stainless-code.com/layers/reference/call.md), and `response` is the answer once there is one. Don’t change them. A change makes a new entry.

<!-- end -->

## The other functions

<!-- page: reference/client#the-other-functions -->

| Function                                            | What it does                         |
| --------------------------------------------------- | ------------------------------------ |
| `layerOptions(options)`                             | Gives them back, with their types    |
| `layerKey<R>()(key)`                                | A key that knows its answer          |
| `createLayerGroup(client, call, options)`           | A group without a framework          |
| `createCallContext(stack, layer, state, rootProps)` | The `call` for an outlet of your own |
| `notifyManager.batch(run)`                          | Several changes, one notice          |

<!-- end -->
