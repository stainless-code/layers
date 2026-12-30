import { PayloadValidationError } from "./errors";
import type { StandardSchemaV1 } from "./standardSchema";

/** Unifies schema libraries and parser functions behind one validation contract. */
export type Validator<Output> =
  | StandardSchemaV1<unknown, Output>
  | ((input: unknown) => Output);

/** Preserves a validator's pre-transform payload type in generic APIs. */
export type InferValidatorInput<V> =
  V extends StandardSchemaV1<infer I, unknown>
    ? I
    : V extends (input: infer I) => unknown
      ? I
      : never;

/** Preserves a validator's post-transform payload type in generic APIs. */
export type InferValidatorOutput<V> =
  V extends StandardSchemaV1<unknown, infer O>
    ? O
    : V extends (input: never) => infer O
      ? O
      : never;

/** Schema/parser **input** for validated `open` / {@link ValidatedLayerHandle}. */
export type OpenValidatePayload<V extends Validator<unknown>> =
  V extends StandardSchemaV1
    ? StandardSchemaV1.InferInput<V>
    : InferValidatorInput<V>;

/** A schema may be a function too, like the ones of arktype. */
function isStandardSchema(v: unknown): v is StandardSchemaV1 {
  if (v === null || (typeof v !== "object" && typeof v !== "function"))
    return false;
  try {
    const { "~standard": schema } = v as Partial<StandardSchemaV1>;
    return typeof schema?.validate === "function";
  } catch {
    // A getter or a proxy of the app has thrown.
    return false;
  }
}

/**
 * Runs synchronous validation and returns output that may differ from the input.
 * Async Standard Schema validators are unsupported.
 * Invalid input is reported as {@link PayloadValidationError}.
 *
 * @internal
 */
export function validatePayload<Output>(
  validate: Validator<Output>,
  input: unknown,
): Output {
  if (isStandardSchema(validate)) {
    const result = (validate as StandardSchemaV1<unknown, Output>)[
      "~standard"
    ].validate(input);
    if (isAsync(result)) throw refuseAsync(result);
    if (result.issues) {
      throw new PayloadValidationError(
        result.issues.map((i) => ({
          message: i.message,
          path: i.path?.map((p) => (typeof p === "object" ? p.key : p)),
        })),
      );
    }
    // A schema of arktype that ends in an async function answers at once, with a promise.
    if (isAsync(result.value)) throw refuseAsync(result.value);
    return result.value;
  }
  let output: Output;
  try {
    output = (validate as (input: unknown) => Output)(input);
  } catch (cause) {
    if (cause instanceof PayloadValidationError) throw cause;
    throw new PayloadValidationError(
      [{ message: cause instanceof Error ? cause.message : String(cause) }],
      { cause },
    );
  }
  if (isAsync(output)) throw refuseAsync(output);
  return output;
}

/** Not `instanceof Promise`: it may come from another realm. */
function isAsync(result: unknown): result is PromiseLike<unknown> {
  return typeof (result as PromiseLike<unknown> | null)?.then === "function";
}

function refuseAsync(result: PromiseLike<unknown>): Error {
  // Nobody waits for it, so its rejection must not end up unhandled.
  Promise.resolve(result).catch(() => {});
  return new Error(
    "[layers] Async payload validation is not supported — use a synchronous schema.",
  );
}
