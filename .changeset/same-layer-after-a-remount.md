---
"@stainless-code/layers": patch
"@stainless-code/react-layers": patch
"@stainless-code/preact-layers": patch
"@stainless-code/solid-layers": patch
"@stainless-code/vue-layers": patch
"@stainless-code/lit-layers": patch
---

An `AppLayer` that unmounts and mounts again while a blocker still decides about an answer gets the same layer back, and hears that answer. That happens when React hides and shows it, or when a Lit host moves in the page. Before, a second layer opened next to the first one, and the answer went unheard.
