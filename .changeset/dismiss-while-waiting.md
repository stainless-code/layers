---
"@stainless-code/layers": patch
"@stainless-code/react-layers": patch
"@stainless-code/preact-layers": patch
"@stainless-code/solid-layers": patch
"@stainless-code/vue-layers": patch
"@stainless-code/lit-layers": patch
---

A layer that is dismissed while it waits in a serial queue leaves the queue and never mounts. This also holds for a handle's `dismiss` and for an `AppLayer` that is closed or unmounted while it waits.
