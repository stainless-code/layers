---
"@stainless-code/react-layers": patch
"@stainless-code/preact-layers": patch
"@stainless-code/solid-layers": patch
"@stainless-code/vue-layers": patch
"@stainless-code/lit-layers": patch
---

`AppLayer` closes only its own layer, stays in control after a quick close and reopen, and no longer leaves an unhandled rejection behind when it is cancelled. Errors from `loadFn` and `validate` are still reported.
