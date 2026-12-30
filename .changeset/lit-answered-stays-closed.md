---
"@stainless-code/lit-layers": patch
---

An answered `AppLayer` no longer opens again at the next render of its host. It stays closed until `open` was `false`, also if the host moves in the page.
