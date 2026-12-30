---
"@stainless-code/solid-layers": patch
---

**Security, if you render Solid on a server:** a visitor could get to see a dialog of another visitor. `createStackHook()` without a `client` made one client for the whole server, so a layer that was opened while the page was rendered could end up in the page of somebody else. Now every `StackProvider` makes its own client, as in the other adapters.

In the browser, two `StackProvider`s of the same hook no longer share their layers. If your app has two and needs that, pass the client: `createStackHook({ client: new LayerClient() })`. On a server, don't do that in a module, because all requests would share it.
