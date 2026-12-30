---
"@stainless-code/layers": minor
"@stainless-code/react-layers": minor
"@stainless-code/preact-layers": minor
"@stainless-code/solid-layers": minor
"@stainless-code/vue-layers": minor
"@stainless-code/svelte-layers": minor
"@stainless-code/angular-layers": minor
"@stainless-code/lit-layers": minor
"@stainless-code/alpine-layers": minor
---

The types tell the truth about the answer of a layer. Nothing changes at runtime, but TypeScript may point at up to three kinds of lines in your app.

This crashed when the user closed the dialog without a file, and the editor said nothing:

```ts
const picker = useLayer(filePicker); // layerOptions<Props, File | undefined>
const file = (await picker.open(props)) as File;
upload(file.name);
```

The answer had the type `unknown`, so you needed the cast, and the cast hid the `undefined`. Now the answer has the type that you gave to `layerOptions`.

**1. `createLayer`, `useLayer` and `injectLayer` know the type of the answer**

Remove the cast, and look at what the editor says.

```ts
// before
const file = (await picker.open(props)) as File;
upload(file.name);

// after
const file = await picker.open(props);
if (file) upload(file.name);
```

`dismiss` and `cancelQueued` need an answer now, unless it may be `undefined`:

```ts
// before
confirm.dismiss();

// after
confirm.dismiss(false);
```

If you never named the type of the answer, it is `void`, as it always was for `client.open`. Name it:

```ts
// before
const confirm = layerOptions<Props>({ key: ["confirm"] });

// after
const confirm = layerOptions<Props, boolean>({ key: ["confirm"] });
```

**2. `onResolved` of an `AppLayer` may get `undefined`** (React, Preact, Solid, Vue, Lit)

It always did when the layer closed without an answer, for example after `open={false}`.

```tsx
// before
<AppLayer onResolved={(ok: boolean) => save(ok)} … />

// after
<AppLayer onResolved={(ok) => ok !== undefined && save(ok)} … />
```

**3. `layerOptions` takes no `rootProps`**

They were never read. Pass them to the outlet or the app host.

```tsx
// before
const confirm = layerOptions<Props, boolean>({
  key: ["confirm"],
  rootProps: { theme: "dark" },
});
<StackOutlet stack="confirm" />;

// after
const confirm = layerOptions<Props, boolean>({ key: ["confirm"] });
<StackOutlet stack="confirm" rootProps={{ theme: "dark" }} />;
```
