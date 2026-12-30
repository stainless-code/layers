---
"@stainless-code/solid-layers": patch
---

**Security, if you render Solid on a server:** a visitor could get to see a dialog of another visitor. `createStackHook()` without a `client` made one client for the whole server, so a layer that was opened while the page was rendered could end up in the page of somebody else. On a server, every `StackProvider` now makes its own client. In the browser, nothing changes.

A client that you make in a module yourself is still shared by all visitors of a server. Make it inside your `App` there, so that each page gets its own.
