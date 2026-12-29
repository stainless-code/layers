---
"@stainless-code/react-layers": patch
"@stainless-code/preact-layers": patch
"@stainless-code/solid-layers": patch
"@stainless-code/vue-layers": patch
"@stainless-code/lit-layers": patch
---

`AppLayer` treats a cancelled layer as closed and no longer leaves an unhandled rejection behind. Errors from `loadFn` and `validate` are still reported.
