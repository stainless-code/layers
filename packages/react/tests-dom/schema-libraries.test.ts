import {
  isPayloadValidationError,
  LayerClient,
} from "@stainless-code/react-layers";
import type { LayerOptions } from "@stainless-code/react-layers";
import { type } from "arktype";
import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { z as z3 } from "zod-3";
import { z as z4 } from "zod-4";

// Each takes `{ n: "12" }`, and gives `{ n: 12 }`.
const toNumber = {
  "zod 3": z3.object({ n: z3.string().regex(/^\d+$/).transform(Number) }),
  "zod 4": z4.object({ n: z4.string().regex(/^\d+$/).transform(Number) }),
  valibot: v.object({
    n: v.pipe(v.string(), v.digits(), v.transform(Number)),
  }),
  arktype: type({ n: "string.integer.parse" }),
};
const asks = async () => true;
const asynchronous = {
  "zod 3": z3.object({ n: z3.string().refine(asks) }),
  "zod 4": z4.object({ n: z4.string().refine(asks) }),
  valibot: v.objectAsync({ n: v.pipeAsync(v.string(), v.checkAsync(asks)) }),
  "arktype, piped to an async function": type({ n: "string" }).pipe(
    async (value) => value,
  ),
};

function open(validate: unknown, payload: unknown) {
  const client = new LayerClient();
  const answer = client.open({
    key: ["a"],
    payload,
    validate: validate as LayerOptions["validate"],
  } as never);
  const shown = () => client.getStack().getSnapshot();
  return { client, answer, shown };
}

describe("validate with real schema libraries", () => {
  for (const [name, schema] of Object.entries(toNumber))
    it(`${name}: the dialog gets the output, and a wrong payload is refused`, async () => {
      const good = open(schema, { n: "12" });
      expect(good.shown().map((l) => l.payload)).toEqual([{ n: 12 }]);
      await good.client.dismissAll("default");
      await good.answer;

      const wrong = open(schema, { n: "twelve" });
      const error = await wrong.answer.catch((reason: unknown) => reason);
      expect(isPayloadValidationError(error)).toBe(true);
      if (isPayloadValidationError(error)) {
        expect(error.issues[0]!.message).not.toBe("");
        expect(error.issues[0]!.path).toEqual(["n"]);
      }
      expect(wrong.shown()).toEqual([]);
    });

  for (const [name, schema] of Object.entries(asynchronous))
    it(`${name}: refused, because it is async`, async () => {
      const { answer, shown } = open(schema, { n: "12" });
      const error = await answer.catch((reason: unknown) => reason);
      expect(String(error)).toContain("Async payload validation");
      expect(shown()).toEqual([]);
    });
});
