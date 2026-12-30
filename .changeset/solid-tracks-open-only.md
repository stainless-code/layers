---
"@stainless-code/solid-layers": patch
---

An `AppLayer` that was answered stays closed when a signal changes that its `loadFn` or `validate`, or a subscriber of the stack, has read. Only `open` opens and closes it.
