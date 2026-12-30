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

`createLayer`, `useLayer` and `injectLayer` know the type of the answer now. Until now it was `unknown`, whatever you wrote in `layerOptions`. Only `client.open` had it right. Nothing changes at runtime.

```ts
const filePicker = layerOptions<Props, File | undefined>({ key: ["file"] });
const picker = useLayer(filePicker);

// before: `unknown`, so you had to cast
const file = (await picker.open(props)) as File;
upload(file.name); // crashes when the user closes the dialog, and the editor said nothing

// after: `File | undefined`, and the editor asks for the check
const file = await picker.open(props);
if (file) upload(file.name);
```

A cast to a type that fits the answer still compiles, so you can remove your casts later. But only without the cast does the editor show you such a line.

TypeScript may point at three kinds of lines in your app.

**1. Lines that the `unknown` let through**

`dismiss` and `cancelQueued` need an answer, unless it may be `undefined`:

```ts
// before
confirm.dismiss();

// after
confirm.dismiss(false);
```

And an answer whose type you never named is `void`, as it always was for `client.open`. If you cast it, name it instead:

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

If your app also installs `@stainless-code/layers` itself, update it together with the adapter. Otherwise TypeScript sees two different `LayerClient`s.
