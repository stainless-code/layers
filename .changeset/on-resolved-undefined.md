---
"@stainless-code/react-layers": minor
"@stainless-code/preact-layers": minor
"@stainless-code/solid-layers": minor
"@stainless-code/vue-layers": minor
"@stainless-code/lit-layers": minor
---

**What to change:** a handler for `onResolved` of an `AppLayer` has to accept `undefined`, because its type is `R | undefined` now.

```tsx
// before
<AppLayer onResolved={(ok: boolean) => save(ok)} … />

// after
<AppLayer onResolved={(ok) => ok !== undefined && save(ok)} … />
```

Nothing changes at runtime. `onResolved` always got `undefined` when the layer closed without an answer, for example after `open={false}` or `dismissAll()`. Only TypeScript did not know.
