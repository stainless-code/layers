---
"@stainless-code/layers": patch
"@stainless-code/layers-devtools": patch
---

Layers that are leaving no longer get in the way: `open` goes behind the layers that already wait, and `upsert`, `dismiss` and `update` skip a layer that was already answered. `upsert` of a waiting key updates that entry instead of adding a second one.
