---
"@stainless-code/layers": patch
---

`group.open` after the parent layer has gone ends at once with a `LayerCancelledError` (`parentDismiss`), like a child whose parent goes. Before, nothing drew the new layer and its promise never ended, for example when a handler waited for something while the outer dialog was closed.
