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
"@stainless-code/layers-devtools": patch
"@stainless-code/react-layers-devtools": patch
---

`require()` and Jest find the packages. They get the same file as `import`, so there is only one copy of the core. Jest has to compile ES modules in `node_modules`; the README of the React adapter shows the setting.
