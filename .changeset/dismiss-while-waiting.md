---
"@stainless-code/layers": patch
"@stainless-code/react-layers": patch
"@stainless-code/preact-layers": patch
"@stainless-code/solid-layers": patch
"@stainless-code/vue-layers": patch
"@stainless-code/lit-layers": patch
---

A layer that is dismissed while it waits in a serial queue leaves the queue without mounting. While its blockers decide, it does not mount either, and the queue waits for them at its turn. For a handle's `dismiss`, a key means what is on screen and an id means exactly that layer, mounted or waiting. `{ id: undefined }` names nobody in `dismiss`, `update` and `cancelQueued`. `upsert` no longer reuses a layer that is certain to leave.

An `AppLayer` that is closed or unmounted while it waits leaves the queue too. In React, Preact, Solid and Vue it calls `onResolved(undefined)` when the layer leaves: right away without blockers, once they allow it otherwise, and not at all after a veto. An old open that a blocker held no longer reaches `onResolved` after a newer one.
