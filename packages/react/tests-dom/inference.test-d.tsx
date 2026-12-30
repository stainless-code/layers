import type {
  LayerComponentProps,
  LayerState,
  StandardSchemaV1,
} from "@stainless-code/layers";
import { LayerClient, layerKey, layerOptions } from "@stainless-code/layers";
/**
 * React adapter type-level inference tests. Compiled by `tsc --noEmit`
 * (tsconfig includes `tests-dom/**` + `.tsx`); never executed — vitest's
 * `*.test.{ts,tsx}` glob and bun's `*.test.ts` glob both skip `*.test-d.tsx`.
 * Registered as a knip entry so its exports are not flagged.
 */
import {
  createStackHook,
  useLayer,
  useLayerState,
  useStack,
} from "@stainless-code/react-layers";
import type { AppStack } from "@stainless-code/react-layers";
import { Component, lazy, memo } from "react";

/** Invariant mutual-assignability check. */
export type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
export type Expect<T extends true> = T;

declare const client: LayerClient;

// A DataTag-branded key carries its response type end-to-end.
const removeKey = layerKey<boolean>()(["confirm", "remove"]);

// `layerOptions` auto-tags `key` with `DataTag` so `AppLayer` can infer `R`.
const autoTagged = layerOptions<{ title: string }, boolean>({
  key: ["confirm", "x"],
  component: undefined,
});

const confirmOpts = layerOptions<{ title: string }, boolean>({
  key: ["confirm", "count"],
});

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

const validatedConfirm = {
  key: ["v"],
  validate: idSchema,
};

// `AppLayer` (declarative) infers `R` from `layerOptions`-built options: the
// tagged key carries `R`, so `onResolved` receives it with no generic.
declare const _appHook: ReturnType<typeof createStackHook>;
function _appLayerInfersResponse() {
  _appHook.AppLayer({
    options: autoTagged, // layerOptions<{ title }, boolean>
    open: true,
    payload: { title: "x" },
    onResolved: (r) => {
      const response: boolean | undefined = r; // errors if `R` widened to `void`
      // @ts-expect-error nobody may have answered
      const answered: boolean = r;
      void answered;
      void response;
    },
  });
}
void _appLayerInfersResponse;
void client;

// M1 — `useStack` select return flows through; default is `LayerState[]`.
declare const nSelector: (states: LayerState[]) => { n: number };
type _NSelectorReturn = ReturnType<typeof nSelector>;
function useStackDefault() {
  return useStack({ stack: "s" });
}
export type _UseStackDefaultLayerStates = Expect<
  Equal<ReturnType<typeof useStackDefault>, LayerState[]>
>;
function useStackWithSelect() {
  return useStack<{ n: number }>({ stack: "s", select: nSelector });
}
export type _UseStackSelectorFlows = Expect<
  Equal<ReturnType<typeof useStackWithSelect>, { n: number }>
>;
export type _UseStackSelectorFromDecl = Expect<
  Equal<ReturnType<typeof useStack<_NSelectorReturn>>, { n: number }>
>;
function useStackAcceptsCompare() {
  useStack({ stack: "s", select: nSelector, compare: (a, b) => a.n === b.n });
}
void useStackAcceptsCompare;
function useStackRejectsBadCompare() {
  // @ts-expect-error compare must return boolean
  useStack({ stack: "s", select: nSelector, compare: (_a, _b) => "bad" });
}
void useStackRejectsBadCompare;

// M4 — `useLayerState` honors a DataTag key: `R`/`E` inferred from the key alone.
function useLayerStateTagged() {
  return useLayerState({ key: removeKey });
}
type _ReactUseLayerStateTagged = ReturnType<typeof useLayerStateTagged>;
export type _UseLayerStateInfersResponse = Expect<
  Equal<
    _ReactUseLayerStateTagged,
    LayerState<unknown, boolean, Error, unknown>[]
  >
>;
function useLayerStatePlain() {
  return useLayerState({ key: ["plain"] as const });
}
type _ReactUseLayerStatePlain = ReturnType<typeof useLayerStatePlain>;
export type _UseLayerStatePlainVoid = Expect<
  Equal<_ReactUseLayerStatePlain, LayerState<unknown, void, Error, unknown>[]>
>;
export type _ReactUseLayerStateTaggedResponse = Expect<
  Equal<
    NonNullable<_ReactUseLayerStateTagged[number]>["response"],
    boolean | undefined
  >
>;
export type _ReactUseLayerStatePlainResponse = Expect<
  Equal<
    NonNullable<_ReactUseLayerStatePlain[number]>["response"],
    void | undefined
  >
>;

// Wired `useLayer` — open infers `R` from layerOptions.
function useConfirmLayer() {
  return useLayer(confirmOpts);
}
function openViaUseLayer() {
  const c = useConfirmLayer();
  return c.open({ title: "n" });
}
export type _UseLayerOpenInfersResponse = Expect<
  Equal<Awaited<ReturnType<typeof openViaUseLayer>>, boolean>
>;

// Wired `useLayer` — validated: open accepts INPUT; state uses OUTPUT.
function useValidatedLayer() {
  return useLayer(validatedConfirm);
}
function openViaValidatedUseLayer() {
  const c = useValidatedLayer();
  return c.open({ id: "1" });
}
void openViaValidatedUseLayer;
export type _ValidatedUseLayerOpenAcceptsInput = Expect<
  Equal<
    Parameters<ReturnType<typeof useValidatedLayer>["open"]>[0],
    { id: string }
  >
>;
function openViaValidatedUseLayerWrongPayload() {
  const c = useValidatedLayer();
  // @ts-expect-error output shape is not the schema input
  return c.open({ id: 1 });
}
void openViaValidatedUseLayerWrongPayload;
export type _ValidatedUseLayerStatePayload = Expect<
  Equal<
    ReturnType<typeof useValidatedLayer>["state"][number]["payload"],
    { id: number }
  >
>;

// PayloadArg optionality on wired `useLayer`.
const voidOpts = layerOptions<void, boolean>({ key: ["void"] });
function useVoidLayer() {
  return useLayer(voidOpts);
}
function openVoidUseLayerOmitted() {
  return useVoidLayer().open();
}
void openVoidUseLayerOmitted;

const reqOpts = layerOptions<{ title: string }>({ key: ["req"] });
function openReqUseLayerOmitted() {
  // @ts-expect-error payload is required for a payload with required fields
  return useLayer(reqOpts).open();
}
void openReqUseLayerOmitted;

// M4 — scoped `open` (createStackHook/useLayerGroup) infers `R` from a DataTag key.
declare const appStack: AppStack;
function openScopedTagged() {
  return appStack.open({ key: removeKey, payload: { title: "Remove?" } });
}
export type _ScopedOpenInfersResponse = Expect<
  Equal<Awaited<ReturnType<typeof openScopedTagged>>, boolean>
>;
function openScopedPlain() {
  return appStack.open({ key: ["plain"], payload: { title: "hi" } });
}
export type _ScopedOpenPlainVoid = Expect<
  Equal<Awaited<ReturnType<typeof openScopedPlain>>, void>
>;

// Optional payload propagates through the scoped `open` wrapper: a void payload
// may be omitted; a required-field payload must still be provided.
function openScopedVoidOmitted() {
  return appStack.open<void>({ key: ["void"] });
}
void openScopedVoidOmitted;
function openScopedRequiredOmitted() {
  // @ts-expect-error payload with required fields must be provided
  return appStack.open<{ title: string }>({ key: ["req"] });
}
void openScopedRequiredOmitted;

// The answer of `useLayer` keeps `undefined` and `null`. CI also runs this file against the
// published types, where the internal fields of `LayerOptions` are missing.
type Answer<H extends () => { open: (...args: never[]) => unknown }> = Awaited<
  ReturnType<ReturnType<H>["open"]>
>;
const orUndefined = () =>
  useLayer(layerOptions<{ title: string }, string | undefined>({ key: ["a"] }));
const orNull = () =>
  useLayer(layerOptions<{ title: string }, string | null>({ key: ["a"] }));
const oneOf = () =>
  useLayer(layerOptions<{ title: string }, "yes" | "no">({ key: ["a"] }));
const nothing = () =>
  useLayer(layerOptions<{ title: string }, void>({ key: ["a"] }));
const noAnswerType = () =>
  useLayer(layerOptions<{ title: string }>({ key: ["a"] }));
const noTypes = () => useLayer(layerOptions({ key: ["a"] }));
const inlineTagged = () =>
  useLayer({ key: layerKey<string | undefined>()(["a"]) });
const inlineSpread = () =>
  useLayer({
    ...layerOptions<{ title: string }, string | undefined>({ key: ["a"] }),
    exitingDelay: 100,
  });
const inlinePlain = () => useLayer({ key: ["a"] });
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
declare function Untyped(): null;
declare class TypedClass extends Component<
  LayerComponentProps<{ title: string }, boolean>
> {}
const Memo = memo(Typed);
const Lazy = lazy(async () => ({ default: Typed }));
const ofFunction = () =>
  useLayer(layerOptions({ key: ["a"], component: Typed }));
const ofClass = () =>
  useLayer(layerOptions({ key: ["a"], component: TypedClass }));
const ofMemo = () => useLayer(layerOptions({ key: ["a"], component: Memo }));
const ofLazy = () => useLayer(layerOptions({ key: ["a"], component: Lazy }));
const untypedFunction = () =>
  useLayer(layerOptions({ key: ["a"], component: Untyped }));
export type _AnswerOfComponent = [
  Expect<Equal<Answer<typeof ofFunction>, boolean>>,
  Expect<Equal<Answer<typeof ofClass>, boolean>>,
  Expect<Equal<Answer<typeof ofMemo>, boolean>>,
  Expect<Equal<Answer<typeof ofLazy>, boolean>>,
  Expect<Equal<Answer<typeof untypedFunction>, unknown>>,
];

export function _payloadOfComponent() {
  void ofFunction().open({ title: "a" });
  // @ts-expect-error misspelled
  void ofFunction().open({ titel: "a" });
  // @ts-expect-error missing
  void ofFunction().open();
  void ofClass().open({ title: "a" });
  // @ts-expect-error misspelled
  void ofClass().open({ titel: "a" });
  // @ts-expect-error missing
  void ofClass().open();
  void ofMemo().open({ title: "a" });
  // @ts-expect-error misspelled
  void ofMemo().open({ titel: "a" });
  // @ts-expect-error missing
  void ofMemo().open();
  void ofLazy().open({ title: "a" });
  // @ts-expect-error misspelled
  void ofLazy().open({ titel: "a" });
  // @ts-expect-error missing
  void ofLazy().open();
}

/** A component may use its own options, also if what it returns depends on them. */
function Again({ call }: LayerComponentProps<{ title: string }, boolean>) {
  const self = useLayer(again);
  return self.top ? null : <button onClick={() => void call.end(true)} />;
}
const again = layerOptions({ key: ["a"], component: Again });
