---
"@stainless-code/angular-layers": patch
---

`renderStack` sets only the inputs that a component declares. A dialog with just `call` and `payload` no longer logs an error (`NG0303`) for each of the other layer props.
