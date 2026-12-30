import { expect, it } from "bun:test";

import * as published from "layers-0.2.5";

import {
  isLayerCancelledError,
  isLayerKeyError,
  isPayloadValidationError,
} from "./index";

it("knows an error from another copy of the core", () => {
  const cancelled = new published.LayerCancelledError();
  const key = new published.LayerKeyError("message");
  const payload = new published.PayloadValidationError([]);
  const known = [cancelled, key, payload].map((error) => [
    isLayerCancelledError(error),
    isLayerKeyError(error),
    isPayloadValidationError(error),
  ]);
  expect(known).toEqual([
    [true, false, false],
    [false, true, false],
    [false, false, true],
  ]);
  expect(isLayerCancelledError({ name: "LayerCancelledError" })).toBe(false);
});
