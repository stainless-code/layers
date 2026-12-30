---
"@stainless-code/layers": patch
"@stainless-code/react-layers": patch
"@stainless-code/preact-layers": patch
"@stainless-code/solid-layers": patch
"@stainless-code/vue-layers": patch
"@stainless-code/svelte-layers": patch
"@stainless-code/angular-layers": patch
"@stainless-code/lit-layers": patch
"@stainless-code/alpine-layers": patch
---

During development, a warning says when nothing shows a stack, for example because the outlet is missing or its name is mistyped. Before, `open()` waited without a word.

```text
[layers] Nothing shows the stack "confirm", so nobody can answer the layer ["confirm"]. Is an outlet for this stack on the page? Other stacks in use: "confrim". If an outlet comes later, or you draw it yourself without its `call`, ignore this.
```

It comes once per stack, a second after the layer was opened, and never for a stack that has shown a layer before or that somebody reads as a whole, for example with `useStack()`. Nothing else changes, and nothing of it is left in a production build. An app with its own core and an adapter up to 0.3.0 can get it although an outlet is there; update both together.
