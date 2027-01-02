# Roadmap

Forward-looking work only — not a mirror of `src/`. Shipped features live in [`architecture.md`](./architecture.md) + [`glossary.md`](./glossary.md). Pull requests welcome; open an issue first for anything below so we can agree on shape.

## Backlog (grill before building)

- **Devtools packages for other frameworks** — thin ones for Vue, Solid and others, like `react-layers-devtools`.
- **Devtools bus commands / time-travel** — EventClient bidirectional + recorder (live-ref actions cover v1).
- **`LayerStack.setOptions`** — mutate `scope`/`gcTime`/`dismissAllMode` post-construction so `handle.stack.setOptions(...)` works.
- **Multi-TypeScript type-test matrix** — run `.test-d` across TS versions in CI to guard the inference surface (DataTag / overloads). Low effort, high ROI.
- **TypeScript 7** — native Go `tsc` / LSP (typically 8–12× faster). Repo is on 6.0.3; `latest` is 7.0.x. Blockers: no stable programmatic API until 7.1 (typescript-eslint / Volar / Vue·Svelte·Astro·MDX stay on 6 via `@typescript/typescript6` or npm aliases); 6.0 deprecations are hard errors (`types: []` default, `rootDir: ./`, no `baseUrl` / `moduleResolution: node`, etc.). Path: clear 6.0 deprecations → dual-install 7 `tsc` + 6 API for tooling → flip when 7.1 API + ecosystem catch up. Pairs with the type-test matrix.
- **Infer `D` from `loadFn`** — type a layer's `data` from the `loadFn` return without an explicit generic. Needs a dedicated type pass (interacts with the `const Key` inference).
- **`initialSnapshot` (SSR rehydration)** — seed a stack so layers render server-side and hydrate (layers are client-only today; the `transition` axis would hydrate as `settled`).
- **Thenable `.status`** — expose a layer / `open` promise that React Suspense can read.
- **`open` rate-limiting** — optional throttle/debounce on layer opens.

## Adapters

- **Qwik** + **Marko** + **Angular SSR** bindings if demand materializes.
- **React Native**: works on iOS with `@stainless-code/react-layers`, tried by hand on a simulator (guide: `/guides/react-native`). Android is untested. Nothing runs it automatically: `apps/examples/react-native` is only type-checked.
- A **`HostAdapter`** contract is deliberately **not** planned — `StackOutlet` renders inline; consumers wrap it in their own `createPortal` / root host if they need a different target. Keeping the core agnostic means no host/portal abstraction baked in.

## Docs site (`apps/docs/`)

What readers see as planned is on the [public roadmap](https://stainless-code.com/layers/roadmap) (`apps/docs/pages/_roadmap/parts.ts`). Only the maintainer decides what stands there, because it is a promise.

- **Object on the home page**: a placeholder until one is chosen (`apps/docs/pages/_signature/`).
- **MCP server and Ask AI**: need a server (`deployment.output: "server"`), an API key and rate limits. `llms.txt`, `llms-full.txt` and a Markdown file for every page and framework cover agents without one.

## Out of scope

- Sidecar / nested-portal hosting, route masking, and z-order management — these are consumer concerns, not core. Re-evaluate only if a real consumer needs them and the agnostic contract can express it without leaking library- or framework-specific details.
