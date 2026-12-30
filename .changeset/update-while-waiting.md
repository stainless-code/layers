---
"@stainless-code/layers": patch
---

A handle's `update` reaches a layer that waits in a serial stack, by key and by id. Without an id it does so only if no layer with the key is mounted, not even a leaving one.
