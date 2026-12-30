# @stainless-code/preact-layers

<p align="center">
  <img src="https://stainless-code.com/layers/icon.svg" alt="Layers" height="48" />
</p>

Modals are just async functions you forgot to `await`.

The Preact adapter for Layers — open any layer from anywhere and `await` a typed result. State coordination, not UI ownership: Layers owns the stack/keys/transitions/await contract; you own rendering, focus, portals, and a11y.

[![bundle size](https://deno.bundlejs.com/?q=@stainless-code/preact-layers&config=%7B%22esbuild%22%3A%7B%22external%22%3A%5B%22preact%22%5D%7D%7D&badge=detailed)](https://bundlejs.com/?q=@stainless-code/preact-layers&config=%7B%22esbuild%22%3A%7B%22external%22%3A%5B%22preact%22%5D%7D%7D)

> Experimental — the API may change between minor releases. Pin your version.

## Install

`bun add @stainless-code/preact-layers`

**Peer:** `preact` (`>=10.19.0`)

## Taste

```tsx
import {
  layerOptions,
  StackProvider,
  StackOutlet,
  useLayer,
  type LayerComponentProps,
} from "@stainless-code/preact-layers";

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

**TS7022 or TS7023, "implicitly has type 'any'".** A component uses its own handle and returns something that depends on it. Give the function a return type, like `VNode | null`. Inside `memo` or `forwardRef` that is needed in every version of TypeScript, for a plain function only up to 5.4.

**`Cannot read properties of undefined (reading '__H')` on a server, with Preact 10.** Preact 10 has one copy for `require()` and another one for `import`, and this package uses the one for `import`. In CommonJS code, load Preact and its renderer with `await import("preact")` and `await import("preact-render-to-string")`. A plain `import` isn't enough if TypeScript or Babel turn it into `require()`.

## Docs

- [Preact adapter](https://stainless-code.com/layers/adapters/preact)
- [Getting started](https://stainless-code.com/layers/guides/getting-started)
- [When to use Layers](https://stainless-code.com/layers/concepts/when-to-use)
- [Stability & versioning](https://stainless-code.com/layers/concepts/stability)
- [Full docs](https://stainless-code.com/layers)

[Source on GitHub](https://github.com/stainless-code/layers/tree/main/packages/preact)
