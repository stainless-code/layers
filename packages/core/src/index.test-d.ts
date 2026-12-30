/**
 * Core type-level inference tests. Compiled by `tsc --noEmit` (tsconfig
 * includes `src/**`); never executed — bun's `*.test.ts` glob skips
 * `*.test-d.ts`. Registered as a knip entry so its exports are not flagged.
 */
import {
  LayerClient,
  createLayer,
  layerKey,
  layerOptions,
} from "@stainless-code/layers";
import type {
  DataTag,
  DefaultLayerError,
  DismissAllArgs,
  EndArgs,
  InferDataTagError,
  InferDataTagResponse,
  LayerCallContext,
  LayerComponentProps,
  LayerKey,
  LayerStack,
  OmitKeyof,
  StandardSchemaV1,
} from "@stainless-code/layers";

/** Invariant mutual-assignability check. */
export type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
export type Expect<T extends true> = T;

declare const client: LayerClient;

// A DataTag-branded key carries its response type: `open` infers `boolean`
// with no explicit generic anywhere.
const removeKey = layerKey<boolean>()(["confirm", "remove"]);
function openTagged() {
  return client.open({ key: removeKey, payload: { title: "Remove?" } });
}
export type _TaggedKeyInfersResponse = Expect<
  Equal<Awaited<ReturnType<typeof openTagged>>, boolean>
>;

// Sanity (negative): the tagged response is NOT `string`.
export type _TaggedKeyNotString = Expect<
  // @ts-expect-error boolean is not assignable to string
  Equal<Awaited<ReturnType<typeof openTagged>>, string>
>;

// The existing `layerOptions<P, R>` generic path still infers end-to-end.
const confirmOpts = layerOptions<{ title: string }, number>({
  key: ["confirm", "count"],
});
function openViaOptions() {
  return client.open({ ...confirmOpts, payload: { title: "n" } });
}
// Root props belong to the outlet or the app host, not to a single layer.
// @ts-expect-error `rootProps` was never read here
void layerOptions({ key: ["root"], rootProps: { theme: "dark" } });

export type _LayerOptionsInfersResponse = Expect<
  Equal<Awaited<ReturnType<typeof openViaOptions>>, number>
>;

// `layerOptions` auto-tags `key` with `DataTag` so spread-into-`open` infers
// `R` without an explicit generic on `open`.
const autoTagged = layerOptions<{ title: string }, boolean>({
  key: ["confirm", "x"],
  component: undefined,
});
export type _AutoTaggedKeyIsDataTag = Expect<
  (typeof autoTagged)["key"] extends DataTag<LayerKey, boolean, Error>
    ? true
    : false
>;
export type _AutoTaggedKeyCarriesResponse = Expect<
  Equal<InferDataTagResponse<(typeof autoTagged)["key"]>, boolean>
>;
function openViaAutoTagged() {
  return client.open({ ...autoTagged, payload: { title: "Remove?" } });
}
export type _AutoTaggedSpreadInfersResponse = Expect<
  Equal<Awaited<ReturnType<typeof openViaAutoTagged>>, boolean>
>;

// A custom error type rides along on the tag.
const errKey = layerKey<string, TypeError>()(["confirm", "err"]);
export type _TaggedKeyErrorType = Expect<
  Equal<InferDataTagError<typeof errKey>, TypeError>
>;

// A1 — `DataTag` is idempotent: re-branding an already-tagged key keeps the
// first tag (no `never`-collapse from intersecting conflicting responses).
export type _DataTagIdempotent = Expect<
  Equal<
    DataTag<DataTag<["x"], boolean, Error>, string, TypeError>,
    DataTag<["x"], boolean, Error>
  >
>;
export type _DataTagIdempotentResponse = Expect<
  Equal<
    InferDataTagResponse<DataTag<DataTag<["x"], boolean, Error>, string>>,
    boolean
  >
>;

// A3 — `OmitKeyof` is key-checked: a real key omits, a typo'd key is an error.
export type _OmitKeyofRemovesKey = Expect<
  Equal<keyof OmitKeyof<{ a: 1; b: 2 }, "a">, "b">
>;
// @ts-expect-error "c" is not a key of the target
export type _OmitKeyofRejectsTypo = OmitKeyof<{ a: 1; b: 2 }, "c">;

// Unaugmented, DefaultLayerError resolves to Error (do NOT augment Register here — augmentation is global and would flip every other assertion).
export type _DefaultErrorIsError = Expect<Equal<DefaultLayerError, Error>>;

// `validate` at `open`: payload arg is the schema INPUT; layer stores OUTPUT (`P`).
const idSchema = {
  "~standard": {
    version: 1,
    vendor: "test",
    validate: (v: unknown) => ({
      value: { id: Number((v as { id: string }).id) },
    }),
    types: undefined as unknown as {
      input: { id: string };
      output: { id: number };
    },
  },
} as StandardSchemaV1<{ id: string }, { id: number }>;

function openValidated() {
  return client.open({
    key: ["v"],
    validate: idSchema,
    payload: { id: "1" },
  });
}
export type _ValidateOpenAcceptsInput = Expect<
  Equal<Awaited<ReturnType<typeof openValidated>>, void>
>;

function openValidatedWrongPayload() {
  // @ts-expect-error output shape is not the schema input
  return client.open({
    key: ["v"],
    validate: idSchema,
    payload: { id: 1 },
  });
}
void openValidatedWrongPayload;

// No `validate`: `open` still takes `payload: P` (unchanged).
const plainOpts = layerOptions<{ title: string }>({ key: ["plain"] });
function openNoValidate() {
  return client.open({ ...plainOpts, payload: { title: "hi" } });
}
export type _NoValidateOpenAcceptsP = Expect<
  Equal<Awaited<ReturnType<typeof openNoValidate>>, void>
>;
function openNoValidateWrongPayload() {
  // @ts-expect-error title must be string
  return client.open({
    ...plainOpts,
    payload: { title: 1 },
  });
}
void openNoValidateWrongPayload;

// Optional payload — `payload` is omittable exactly when `P` admits `undefined`.

// (a) void payload → omittable.
const voidOpts = layerOptions<void>({ key: ["void"] });
function openVoidOmitted() {
  return client.open(voidOpts);
}
function openVoidSpread() {
  return client.open({ ...voidOpts });
}
void openVoidOmitted;
void openVoidSpread;

// (b) no generic → P = unknown → omittable.
const unknownOpts = layerOptions({ key: ["unknown"] });
function openUnknownOmitted() {
  return client.open(unknownOpts);
}
void openUnknownOmitted;

// (c) `T | undefined` payload → omittable, or pass a value.
const maybeOpts = layerOptions<{ color?: string } | undefined>({
  key: ["maybe"],
});
function openMaybeOmitted() {
  return client.open(maybeOpts);
}
function openMaybeProvided() {
  return client.open({ ...maybeOpts, payload: { color: "red" } });
}
void openMaybeOmitted;
void openMaybeProvided;

// (d) required-field object → payload REQUIRED (omitting is an error).
const reqOpts = layerOptions<{ title: string }>({ key: ["req"] });
function openReqOmitted() {
  // @ts-expect-error payload is required for a payload with required fields
  return client.open(reqOpts);
}
void openReqOmitted;

// (e) all-optional-fields object WITHOUT `| undefined` → still REQUIRED
// (the "unless you type it that way" rule — opt in via `| undefined`).
const optFieldsOpts = layerOptions<{ color?: string }>({ key: ["optf"] });
function openOptFieldsOmitted() {
  // @ts-expect-error payload required unless the type admits `undefined`
  return client.open(optFieldsOpts);
}
void openOptFieldsOmitted;

declare const confirmClient: LayerClient;

// createLayer — plain handle infers response from layerOptions.
const confirmOptsForHandle = layerOptions<{ title: string }, number>({
  key: ["confirm", "count"],
});
const confirmHandle = createLayer(confirmOptsForHandle, confirmClient);
function openViaHandle() {
  return confirmHandle.open({ title: "n" });
}
export type _CreateLayerInfersResponse = Expect<
  Equal<Awaited<ReturnType<typeof openViaHandle>>, number>
>;

// createLayer — validated handle: open accepts INPUT, not OUTPUT.
const validatedHandle = createLayer(
  {
    key: ["v"],
    validate: idSchema,
  },
  confirmClient,
);
function openViaValidatedHandle() {
  return validatedHandle.open({ id: "1" });
}
void openViaValidatedHandle;
export type _ValidatedHandleOpenAcceptsInput = Expect<
  Equal<Parameters<(typeof validatedHandle)["open"]>[0], { id: string }>
>;
function openViaValidatedHandleWrongPayload() {
  // @ts-expect-error output shape is not the schema input
  return validatedHandle.open({ id: 1 });
}
void openViaValidatedHandleWrongPayload;

// createLayer — PayloadArg optionality on the handle.
const voidHandle = createLayer(
  layerOptions<void, boolean>({ key: ["void"] }),
  confirmClient,
);
function openVoidHandleOmitted() {
  return voidHandle.open();
}
void openVoidHandleOmitted;

const reqHandle = createLayer(
  layerOptions<{ title: string }>({ key: ["req"] }),
  confirmClient,
);
function openReqHandleOmitted() {
  // @ts-expect-error payload is required for a payload with required fields
  return reqHandle.open();
}
void openReqHandleOmitted;

// createLayer — current is typed from options payload.
export type _CreateLayerCurrentPayload = Expect<
  Equal<
    NonNullable<(typeof confirmHandle)["current"]>["state"]["payload"],
    { title: string }
  >
>;

// EndArgs — response optional iff `undefined extends R` (twin of PayloadArg).
declare const voidCall: LayerCallContext<unknown, void>;
function endVoidOmitted() {
  return voidCall.end();
}
void endVoidOmitted;
function endVoidUndefined() {
  return voidCall.end(undefined);
}
void endVoidUndefined;
function endVoidForce() {
  return voidCall.end(undefined, { force: true });
}
void endVoidForce;
function endVoidOptsOnly() {
  // @ts-expect-error opts-only — pass response (or undefined) before force
  return voidCall.end({ force: true });
}
void endVoidOptsOnly;
function endVoidTrue() {
  // @ts-expect-error void response is not boolean
  return voidCall.end(true);
}
void endVoidTrue;

declare const boolCall: LayerCallContext<unknown, boolean>;
function endBoolOmitted() {
  // @ts-expect-error boolean response is required
  return boolCall.end();
}
void endBoolOmitted;
function endBoolTrue() {
  return boolCall.end(true);
}
void endBoolTrue;

declare const optCall: LayerCallContext<unknown, boolean | undefined>;
function endOptOmitted() {
  return optCall.end();
}
void endOptOmitted;
function endOptTrue() {
  return optCall.end(true);
}
void endOptTrue;

export type _EndArgsVoidOptional = Expect<
  Equal<EndArgs<void>, [response?: void, opts?: { force?: boolean }]>
>;
export type _EndArgsBoolRequired = Expect<
  Equal<EndArgs<boolean>, [response: boolean, opts?: { force?: boolean }]>
>;

// Handle dismiss — same gate (closes always-optional hole).
const voidDismissHandle = createLayer(
  layerOptions<{ n: number }, void>({ key: ["void-dismiss"] }),
  confirmClient,
);
function dismissVoidHandleOmitted() {
  return voidDismissHandle.dismiss();
}
void dismissVoidHandleOmitted;

const boolDismissHandle = createLayer(
  layerOptions<{ n: number }, boolean>({ key: ["bool-dismiss"] }),
  confirmClient,
);
function dismissBoolHandleOmitted() {
  // @ts-expect-error boolean response is required on the handle
  return boolDismissHandle.dismiss();
}
void dismissBoolHandleOmitted;
function dismissBoolHandleTrue() {
  return boolDismissHandle.dismiss(true);
}
void dismissBoolHandleTrue;

function cancelQueuedVoidHandleOmitted() {
  return voidDismissHandle.cancelQueued();
}
void cancelQueuedVoidHandleOmitted;
function cancelQueuedBoolHandleOmitted() {
  // @ts-expect-error boolean response is required on cancelQueued
  return boolDismissHandle.cancelQueued();
}
void cancelQueuedBoolHandleOmitted;
function cancelQueuedBoolHandleFalse() {
  return boolDismissHandle.cancelQueued(false);
}
void cancelQueuedBoolHandleFalse;

declare const voidStack: LayerStack<{ n: number }, void>;
function dismissAllVoidOmitted() {
  return voidStack.dismissAll();
}
void dismissAllVoidOmitted;
declare const boolStack: LayerStack<{ n: number }, boolean>;
function dismissAllBoolOmitted() {
  void boolStack.dismissAll(false);
  // @ts-expect-error not an answer
  void boolStack.dismissAll("no");
  return boolStack.dismissAll();
}
void dismissAllBoolOmitted;
export type _DismissAllArgsVoidOptional = Expect<
  Equal<
    DismissAllArgs<void>,
    [
      response?: void,
      opts?: { mode?: "skipBlocked" | "stopAtBlocked" | "force" },
    ]
  >
>;

// The answer of `createLayer` keeps `undefined` and `null`. CI also runs this file against the
// published types, where the internal fields of `LayerOptions` are missing.
type Answer<H extends () => { open: (...args: never[]) => unknown }> = Awaited<
  ReturnType<ReturnType<H>["open"]>
>;
const orUndefined = () =>
  createLayer(
    layerOptions<{ title: string }, string | undefined>({ key: ["a"] }),
    client,
  );
const orNull = () =>
  createLayer(
    layerOptions<{ title: string }, string | null>({ key: ["a"] }),
    client,
  );
const oneOf = () =>
  createLayer(
    layerOptions<{ title: string }, "yes" | "no">({ key: ["a"] }),
    client,
  );
const nothing = () =>
  createLayer(layerOptions<{ title: string }, void>({ key: ["a"] }), client);
const noAnswerType = () =>
  createLayer(layerOptions<{ title: string }>({ key: ["a"] }), client);
const noTypes = () => createLayer(layerOptions({ key: ["a"] }), client);
const inlineTagged = () =>
  createLayer({ key: layerKey<string | undefined>()(["a"]) }, client);
const inlineSpread = () =>
  createLayer(
    {
      ...layerOptions<{ title: string }, string | undefined>({ key: ["a"] }),
      exitingDelay: 100,
    },
    client,
  );
const inlinePlain = () => createLayer({ key: ["a"] }, client);
export type _KeepsAnswer = [
  Expect<Equal<Answer<typeof orUndefined>, string | undefined>>,
  Expect<Equal<Answer<typeof orNull>, string | null>>,
  Expect<Equal<Answer<typeof oneOf>, "yes" | "no">>,
  Expect<Equal<Answer<typeof nothing>, void>>,
  Expect<Equal<Answer<typeof noAnswerType>, unknown>>,
  Expect<Equal<Answer<typeof noTypes>, unknown>>,
  Expect<Equal<Answer<typeof inlineTagged>, string | undefined>>,
  Expect<Equal<Answer<typeof inlineSpread>, string | undefined>>,
  Expect<Equal<Answer<typeof inlinePlain>, unknown>>,
];
export function _dismissTakesTheAnswer() {
  void orUndefined().dismiss();
  void orUndefined().dismiss("a");
  void nothing().dismiss();
  void noAnswerType().dismiss();
  void orNull().dismiss(null);
  // @ts-expect-error `null` is an answer, no argument is not
  void orNull().dismiss();
  void oneOf().dismiss("yes");
  // @ts-expect-error an answer is needed
  void oneOf().dismiss();
  // @ts-expect-error not one of the answers
  void oneOf().dismiss("maybe");
}
/** Such a cast was needed as long as the answer was `unknown`. It still compiles. */
export async function _aCastStillCompiles() {
  const props = { title: "a" };
  void ((await orUndefined().open(props)) as string);
  void ((await orNull().open(props)) as string);
  void ((await oneOf().open(props)) as "yes" | "no");
  void ((await inlinePlain().open(props)) as boolean);
  void ((await noAnswerType().open(props)) as boolean);
}

// `layerOptions` takes the answer from the component, if its `call` names one.
declare function Typed(
  props: LayerComponentProps<{ title: string }, boolean>,
): null;
const ofComponent = layerOptions({ key: ["a"], component: Typed });
const unnamed = layerOptions({ key: ["a"] });
export type _AnswerOfComponent = [
  Expect<Equal<Answer<() => ReturnType<typeof handleOf>>, boolean>>,
  Expect<Equal<Awaited<ReturnType<typeof openOfComponent>>, boolean>>,
  // As before, if nobody has named the answer.
  Expect<Equal<Awaited<ReturnType<typeof openUnnamed>>, void>>,
];
const handleOf = () => createLayer(ofComponent, client);
const openOfComponent = () =>
  client.open({ ...ofComponent, payload: { title: "a" } });
const openUnnamed = () => client.open(unnamed);

export function _payloadOfComponent() {
  const handle = handleOf();
  void handle.open({ title: "a" });
  // @ts-expect-error misspelled
  void handle.open({ titel: "a" });
  // @ts-expect-error missing
  void client.open(ofComponent);
}

/** A payload that may be `undefined` can be left out. */
export function _payloadMayBeLeftOut() {
  type Maybe = LayerComponentProps<{ title: string } | undefined, boolean>;
  const component = (_props: Maybe) => null;
  const handle = createLayer(layerOptions({ key: ["a"], component }), client);
  void handle.open();
  void handle.open({ title: "a" });
  // @ts-expect-error misspelled
  void handle.open({ titel: "a" });
}

/** A payload that is a function is not taken for an Angular signal. */
export function _payloadMayBeAFunction() {
  const component = (_props: LayerComponentProps<() => string, boolean>) =>
    null;
  const handle = createLayer(layerOptions({ key: ["a"], component }), client);
  void handle.open(() => "a");
  // @ts-expect-error not a function
  void handle.open("a");
}

/** `loadFn` gets the payload of the component, or names one itself. */
export function _loadFnKnowsThePayload() {
  const options = layerOptions({
    key: ["a"],
    component: Typed,
    loadFn: ({ payload }) => payload.title.length,
  });
  const isLoaded: Equal<
    NonNullable<ReturnType<typeof loaded>>["state"]["data"],
    number | undefined
  > = true;
  void isLoaded;
  function loaded() {
    return createLayer(options, client).current;
  }
  const own = layerOptions({
    key: ["a"],
    component: Typed,
    loadFn: ({ payload }: { payload: { title: string; id: number } }) =>
      payload.id,
  });
  // @ts-expect-error `loadFn` needs the `id`
  void createLayer(own, client).open({ title: "a" });
}

/** With a schema next to the options, `open` takes its input. */
export function _schemaTakesItsInput() {
  const component = (_props: LayerComponentProps<{ id: number }, boolean>) =>
    null;
  const options = layerOptions({ key: ["a"], component });
  const handle = createLayer({ ...options, validate: idSchema }, client);
  const answer = handle.open({ id: "1" });
  const isAnswer: Equal<typeof answer, Promise<boolean>> = true;
  void isAnswer;
  // @ts-expect-error the output of the schema
  void handle.open({ id: 1 });
}

/** Props typed as `any` name no answer. */
export function _anyPropsNameNothing() {
  const component = (_props: any) => null;
  const options = layerOptions({ key: ["a"], component });
  const opened = client.open(options);
  const isVoid: Equal<typeof opened, Promise<void>> = true;
  const answer = createLayer(options, client).open();
  const isUnknown: Equal<typeof answer, Promise<unknown>> = true;
  return [isVoid, isUnknown];
}
