---
"@stainless-code/layers": patch
---

A blocker is asked once, also if a listener of `stack.subscribe` or `subscribeNotify` closes the layer while it is told of `dismissing`. Before, that started a second question, and a "yes" to one closed the layer although the other got a "no". A blocker that closes its layer itself is not asked again for that.
