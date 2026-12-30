---
"@stainless-code/lit-layers": patch
---

An `AppLayer` whose host is not in the page waits until the host is back before it opens. Before, such a layer stayed open for good.
