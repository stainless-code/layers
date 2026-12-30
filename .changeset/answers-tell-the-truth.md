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

`createLayer`, `useLayer` and `injectLayer` know the type of the answer now. Until now it was `unknown`, whatever you wrote in `layerOptions`. Nothing changes at runtime.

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

You don't have to write the types twice. `layerOptions` takes the payload and the answer from the component:

```tsx
function Confirm(props: LayerComponentProps<{ title: string }, boolean>) { … }

const confirm = layerOptions({ key: ["confirm"], component: Confirm });
const ok = await useLayer(confirm).open({ title: "Remove?" }); // boolean
```

This works for components of React, Preact, Solid and Vue, and for the classes of Lit and Angular. `loadFn` gets the payload of the component too. If nobody names the answer or the payload, it stays `unknown`. A component with `LayerComponentProps<Props>` has no answer, so there it is `void`.

Up to TypeScript 5.4, a component that opens itself with these options may get an implicit `any` (TS7022, TS7023). Give the component a return type, or name the types: `layerOptions<Payload, Answer>`. From 5.5 on it just works.

A cast to a type that fits the answer still compiles, so you can remove your casts later. But only without the cast does the editor show you a line like the one above.

TypeScript may point at these lines in your app:

**1. `dismiss` and `cancelQueued` need an answer, unless it may be `undefined`**

```tsx
// before
confirm.dismiss();
<button onClick={toast.dismiss} />;

// after
confirm.dismiss(false);
<button onClick={() => toast.dismiss()} />;
```

The second one was a bug: the click event became the answer.

**2. A payload that does not fit the component**

It was `unknown`, so nobody noticed a missing, misspelled or extra field, a `string | undefined` where the component wants a `string`, an extra key in `update`, or `client.open` without a payload.

```ts
// before
confirm.open({ titel: "Remove?" });

// after
confirm.open({ title: "Remove?" });
```

If `layerOptions` has a schema for `validate` and no type arguments, `open` takes the input of the schema now. It took the output, which the schema then refused if the two differ. And a payload that may be `undefined` can be left out: `open()`.

**3. `onResolved` of an `AppLayer` may get `undefined`** (React, Preact, Solid, Vue, Lit)

It always did when the layer closed without an answer, for example after `open={false}`.

```tsx
// before
<AppLayer onResolved={(ok: boolean) => save(ok)} … />

// after
<AppLayer onResolved={(ok) => ok !== undefined && save(ok)} … />
```

In Lit, `AppLayer` from `createStackHook` now takes typed options at all, and `onResolved` gets the type of the answer.

**4. `layerOptions` takes no `rootProps`**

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

**5. Types that you wrote by hand**

The answer has to be the same in types of your own, like `LayerHandle<Props, unknown, …>` or `{ dismiss: () => … }`, in a wrapper that passes on `onResolved`, in one variable for handles of different options, and in a function that returns `client.open(…)` as `Promise<void>` although the component names an answer.

If your app also installs `@stainless-code/layers` itself, update it together with the adapter. Otherwise TypeScript sees two different `LayerClient`s.
