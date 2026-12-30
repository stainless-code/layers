---
"@stainless-code/layers": minor
---

**What to change:** remove `rootProps` from `layerOptions` and pass it to the outlet or the app host.

```tsx
// before
const confirm = layerOptions({
  key: ["confirm"],
  rootProps: { theme: "dark" },
});
<StackOutlet stack="confirm" />;

// after
const confirm = layerOptions({ key: ["confirm"] });
<StackOutlet stack="confirm" rootProps={{ theme: "dark" }} />;
```

Nothing changes at runtime. `rootProps` in `layerOptions` was never read, so `call.root` did not have it.
