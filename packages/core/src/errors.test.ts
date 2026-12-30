import { expect, it } from "bun:test";

import * as published from "layers-0.2.5";

import {
  isLayerCancelledError,
  isLayerKeyError,
  isPayloadValidationError,
  LayerCancelledError,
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

it("does not take an app's own error with the same name for one", () => {
  const own = (name: string) => Object.assign(new Error("own"), { name });
  expect(isLayerCancelledError(own("LayerCancelledError"))).toBe(false);
  expect(isLayerKeyError(own("LayerKeyError"))).toBe(false);
  expect(isPayloadValidationError(own("PayloadValidationError"))).toBe(false);
});

it("knows a subclass that has a name of its own", () => {
  class Stopped extends LayerCancelledError {
    override name = "Stopped";
  }
  expect(isLayerCancelledError(new Stopped())).toBe(true);
});
