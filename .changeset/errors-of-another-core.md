---
"@stainless-code/layers": patch
---

`isLayerCancelledError`, `isLayerKeyError` and `isPayloadValidationError` know an error that comes from another copy of the core, for example when an app and its adapter have different versions.
