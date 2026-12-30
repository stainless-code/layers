---
"@stainless-code/react-layers": patch
"@stainless-code/preact-layers": patch
"@stainless-code/lit-layers": patch
---

`useLayerGroup(call, { scope, gcTime })` does what its options say. In React and Preact both were ignored, in Lit only when a client was passed in. A group with `scope: { strategy: "serial" }` now shows one layer at a time.
