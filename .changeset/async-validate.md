---
"@stainless-code/layers": patch
---

An `async` function for `validate` is refused like an async schema: `open` rejects with an error that says so. Before, the dialog appeared unchecked, with a Promise as its payload, and a rejected check ended up as an unhandled rejection.

With arktype, a wrong payload is refused now. Its schemas are functions, and Layers took them for a plain function, so `validate` checked nothing.
