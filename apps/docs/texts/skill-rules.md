1. **Ask, and go on in the next line.** No `isOpen` flag, no `onConfirm` callback beside it: `const ok = await dialog.open(payload)`.
2. **Every way out answers.** Buttons, Escape, a click outside, a close button: each one calls `call.end(answer)`. If one doesn’t, the line with `await` waits for ever. Escape sends `cancel` to a `<dialog>`, so handle it. [A `Modal` that does](/ui/dialog-element).
3. **Name both types once, in the component:** `LayerComponentProps<Payload, Answer>`. `layerOptions({ key, component })` takes them from there. Only in Svelte and Alpine, or without a `component` in the options, the options name them: `layerOptions<Payload, Answer>`. If somebody can close without an answer, the type says so: `string | undefined`. Then check for `undefined` where you ask.
4. **Something has to hold the layers, and something has to draw them.** Do both once, high in the app. A `stack` with a name of its own needs something that draws that stack.
5. **A `key` is a list that says what it is,** such as `["confirm"]` or `["upload", file.id]`. Only texts, finite numbers, `true`, `false`, `null`, and lists and plain objects of these.
6. **`open` always opens one more.** To change the open one, take `update(patch)` or `upsert(payload)`.
7. **A layer can go without an answer:** after `cancelAll`, or when the dialog around it closes. Then `open` rejects with a `LayerCancelledError`. Ask `isLayerCancelledError(error)` before you report it as a failure.
8. **The code goes on with the answer, not after the animation.** `exitingDelay` keeps the dialog on the page while your code already works.
9. **Layers draws nothing.** Focus, labels and keyboard come from the `<dialog>` element with `showModal()`, or from the UI library of the app. Look at what the app already uses and [connect that](/ui).
10. **On a server, each request has its own client.** One in a shared file mixes up the users. [More about servers](/guides/server).
