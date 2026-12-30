---
"@stainless-code/layers": patch
---

`dismissAll()` no longer waits forever for a blocker of a layer that has already left, for example because it was closed by force. The dismissal that had asked the blocker ends too, no further blocker is asked, and a late answer changes nothing.
