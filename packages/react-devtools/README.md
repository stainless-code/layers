# @stainless-code/react-layers-devtools

**A panel for TanStack Devtools in React that shows every dialog, drawer and toast of Layers.**

A dialog doesn’t go away, and you don’t know what holds it. The panel shows every stack while your app runs: what is open, what waits, what each layer was given, and the last thing that happened.

[![bundle size](https://deno.bundlejs.com/?q=@stainless-code/react-layers-devtools&config=%7B%22esbuild%22%3A%7B%22external%22%3A%5B%22react%22%2C%22react-dom%22%2C%22%40tanstack/react-devtools%22%2C%22%40stainless-code/react-layers%22%2C%22solid-js%22%5D%7D%7D&badge=detailed)](https://bundlejs.com/?q=@stainless-code/react-layers-devtools&config=%7B%22esbuild%22%3A%7B%22external%22%3A%5B%22react%22%2C%22react-dom%22%2C%22%40tanstack/react-devtools%22%2C%22%40stainless-code/react-layers%22%2C%22solid-js%22%5D%7D%7D)

## Install

<!-- page: guides/inspect#in-react -->

```sh
npm i -D @stainless-code/react-layers-devtools @tanstack/react-devtools
```

```tsx
export default function App() {
  return (
    <StackProvider>
      <Page />
      <StackOutlet />
      {import.meta.env.DEV && (
        <TanStackDevtools plugins={[layersDevtoolsPlugin()]} />
      )}
    </StackProvider>
  );
}
```

Put it inside of the provider. Outside, pass your client: `layersDevtoolsPlugin({ client })`.

A button appears in the corner of your page. The panel fills with the first layer that opens or closes while it is there.

<!-- end -->

`layersDevtoolsPlugin` comes from this package, and `TanStackDevtools` from `@tanstack/react-devtools`.

## Read on

- [See what is open](https://stainless-code.com/layers/guides/inspect): the buttons of the panel, and how to keep it in a production build
- [What Layers is](https://stainless-code.com/layers/start/introduction)
- [Changelog](https://stainless-code.com/layers/changelog)

Before version 1.0, a minor version can change a name or a behaviour. [What to expect](https://stainless-code.com/layers/concepts/principles#before-version-10).

MIT licence. [Source on GitHub](https://github.com/stainless-code/layers/tree/main/packages/react-devtools)
