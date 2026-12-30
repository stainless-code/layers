# @stainless-code/react-layers

<p align="center">
  <img src="https://stainless-code.com/layers/icon.svg" alt="Layers" height="48" />
</p>

Modals are just async functions you forgot to `await`.

The React adapter for Layers — open any layer from anywhere and `await` a typed result. State coordination, not UI ownership: Layers owns the stack/keys/transitions/await contract; you own rendering, focus, portals, and a11y.

[![bundle size](https://deno.bundlejs.com/?q=@stainless-code/react-layers&config=%7B%22esbuild%22%3A%7B%22external%22%3A%5B%22react%22%2C%22react-dom%22%5D%7D%7D&badge=detailed)](https://bundlejs.com/?q=@stainless-code/react-layers&config=%7B%22esbuild%22%3A%7B%22external%22%3A%5B%22react%22%2C%22react-dom%22%5D%7D%7D)

> Experimental — the API may change between minor releases. Pin your version.

## Install

`bun add @stainless-code/react-layers`

**Peer:** `react` (`^18.0.0 || ^19.0.0`)

## Taste

```tsx
import {
  layerOptions,
  StackProvider,
  StackOutlet,
  useLayer,
  type LayerComponentProps,
} from "@stainless-code/react-layers";

function ConfirmDialog({
  call,
  payload,
}: LayerComponentProps<{ title: string }, boolean>) {
  return (
    <div role="dialog">
      <h2>{payload.title}</h2>
      <button onClick={() => void call.end(true)}>Yes</button>
      <button onClick={() => void call.end(false)}>No</button>
    </div>
  );
}

const confirm = layerOptions({
  stack: "confirm",
  key: ["confirm", "remove"],
  component: ConfirmDialog,
});

function App() {
  return (
    <StackProvider>
      <StackOutlet stack="confirm" />
      <RemoveButton />
    </StackProvider>
  );
}

function RemoveButton() {
  const c = useLayer(confirm);

  async function handleRemove() {
    const ok = await c.open({ title: "Remove?" });
    if (!ok) return;
    deleteItem();
  }

  return (
    <button type="button" onClick={() => void handleRemove()}>
      Remove
    </button>
  );
}
```

## Troubleshooting

**TS7022 or TS7023, "implicitly has type 'any'".** A component uses its own handle and returns something that depends on it. Give the function a return type, like `ReactNode`. Inside `memo` or `forwardRef` that is needed in every version of TypeScript, for a plain function only up to 5.4.

**Jest: "Must use import to load ES Module", "Cannot use import statement outside a module" or "Unexpected token 'export'".** The packages are ES modules, and Jest has to compile them. Without React Native, it needs a `babel.config.js` with `@babel/preset-env`, and these two lines:

```js
// jest.config.js
module.exports = {
  transform: { "\\.[mc]?[jt]sx?$": "babel-jest" },
  transformIgnorePatterns: [
    "node_modules/(?!(\\.pnpm|\\.bun|@stainless-code)/)",
  ],
};
```

With React Native, it is this. With pnpm or Bun's isolated folders, install `babel-jest` too.

```js
// jest.config.js
module.exports = {
  preset: "@react-native/jest-preset", // up to React Native 0.84: "react-native"
  transform: { "\\.mjs$": "babel-jest" },
  transformIgnorePatterns: [
    "node_modules/(?!(\\.pnpm|\\.bun|(jest-)?react-native|@react-native(-community)?|@stainless-code)/)",
  ],
};
```

## Docs

- [React adapter](https://stainless-code.com/layers/adapters/react)
- [Getting started](https://stainless-code.com/layers/guides/getting-started)
- [When to use Layers](https://stainless-code.com/layers/concepts/when-to-use)
- [Stability & versioning](https://stainless-code.com/layers/concepts/stability)
- [Full docs](https://stainless-code.com/layers)

[Source on GitHub](https://github.com/stainless-code/layers/tree/main/packages/react)
