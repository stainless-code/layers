---
"@stainless-code/solid-layers": patch
---

Installing with Solid 2 now warns or stops, depending on your package manager. Before, it installed silently and the app did not build. Solid 1.6 and newer work as before (`peerDependencies`: `solid-js` `^1.6.0`); support for Solid 2 comes separately.
