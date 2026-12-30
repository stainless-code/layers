import type {
  LayerCallContext,
  LayerState,
  StandardSchemaV1,
} from "@stainless-code/layers";
import { LayerClient, layerKey, layerOptions } from "@stainless-code/layers";
/**
 * Lit adapter type-level inference tests. Compiled by `tsc --noEmit`
 * (tsconfig includes `tests-dom/**`); never executed — vitest's
 * `*.test.{ts,tsx}` glob skips `*.test-d.ts`.
 * Registered as a knip entry so its exports are not flagged.
 */
import type {
  AppLayerProps,
  AppStack,
  MutationFlow,
  StackHandles,
  WiredLayerHandle,
} from "@stainless-code/lit-layers";
import {
  createStackHook,
  useLayer,
  useLayerGroup,
  useLayerState,
  useMutationFlow,
  useStack,
  useStackHandles,
} from "@stainless-code/lit-layers";
import { LitElement } from "lit";
import type { ReactiveControllerHost } from "lit";

/** Invariant mutual-assignability check. */
export type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
export type Expect<T extends true> = T;

declare const host: ReactiveControllerHost;
declare const client: LayerClient;

const removeKey = layerKey<boolean>()(["confirm", "remove"]);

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

declare const nSelector: (states: LayerState[]) => { n: number };

// M1 — `useStack` select return flows through; default is `LayerState[]`.
function useStackDefault() {
  return useStack(host, { stack: "s" });
}
export type _UseStackDefaultLayerStates = Expect<
  Equal<ReturnType<typeof useStackDefault>["current"], LayerState[]>
>;
function useStackWithSelect() {
  return useStack(host, { stack: "s", select: nSelector });
}
export type _UseStackSelectorFlows = Expect<
  Equal<ReturnType<typeof useStackWithSelect>["current"], { n: number }>
>;
function useStackExplicitGeneric() {
  return useStack<ReturnType<typeof nSelector>>(host, {
    stack: "s",
    select: nSelector,
  });
}
export type _UseStackSelectorFromDecl = Expect<
  Equal<ReturnType<typeof useStackExplicitGeneric>["current"], { n: number }>
>;
function useStackAcceptsCompare() {
  useStack(host, {
    stack: "s",
    select: nSelector,
    compare: (a, b) => a.n === b.n,
  });
}
void useStackAcceptsCompare;
function useStackRejectsBadCompare() {
  // @ts-expect-error compare must return boolean
  useStack(host, { stack: "s", select: nSelector, compare: () => "bad" });
}
void useStackRejectsBadCompare;

// M4 — `useLayerState` honors a DataTag key: `R`/`E` inferred from the key alone.
function useLayerStateTagged() {
  return useLayerState(host, { key: removeKey });
}
type _LitUseLayerStateTagged = ReturnType<
  typeof useLayerStateTagged
>["current"];
export type _UseLayerStateInfersResponse = Expect<
  Equal<_LitUseLayerStateTagged, LayerState<unknown, boolean, Error, unknown>[]>
>;
function useLayerStatePlain() {
  return useLayerState(host, { key: ["plain"] as const });
}
type _LitUseLayerStatePlain = ReturnType<typeof useLayerStatePlain>["current"];
export type _UseLayerStatePlainVoid = Expect<
  Equal<_LitUseLayerStatePlain, LayerState<unknown, void, Error, unknown>[]>
>;

// Wired `useLayer` — open infers `R` from layerOptions; `client` is optional.
function useConfirmLayer() {
  return useLayer(host, confirmOpts);
}
function openViaUseLayer() {
  return useConfirmLayer().open({ title: "n" });
}
export type _UseLayerOpenInfersResponse = Expect<
  Equal<Awaited<ReturnType<typeof openViaUseLayer>>, boolean>
>;
// `useLayer` without an explicit client typechecks (resolves from context).
function useLayerNoClient() {
  return useLayer(host, confirmOpts);
}
void useLayerNoClient;

// Wired `useLayer` — validated: open accepts INPUT; state uses OUTPUT.
function useValidatedLayer() {
  return useLayer(host, validatedConfirm);
}
function openViaValidatedUseLayer() {
  return useValidatedLayer().open({ id: "1" });
}
void openViaValidatedUseLayer;
export type _ValidatedUseLayerOpenAcceptsInput = Expect<
  Equal<
    Parameters<ReturnType<typeof useValidatedLayer>["open"]>[0],
    { id: string }
  >
>;
function openViaValidatedUseLayerWrongPayload() {
  // @ts-expect-error output shape is not the schema input
  return useValidatedLayer().open({ id: 1 });
}
void openViaValidatedUseLayerWrongPayload;
export type _ValidatedUseLayerStatePayload = Expect<
  Equal<
    ReturnType<typeof useValidatedLayer>["state"]["current"][number]["payload"],
    { id: number }
  >
>;

// `WiredLayerHandle` exposes reactive `state` / `queued` / `top`.
declare const wired: WiredLayerHandle<{ title: string }, boolean>;
export type _WiredTop = Expect<
  Equal<(typeof wired)["top"], LayerState<{ title: string }, boolean> | null>
>;

// PayloadArg optionality on wired `useLayer`.
const voidOpts = layerOptions<void, boolean>({ key: ["void"] });
function openVoidUseLayerOmitted() {
  return useLayer(host, voidOpts).open();
}
void openVoidUseLayerOmitted;

const reqOpts = layerOptions<{ title: string }>({ key: ["req"] });
function openReqUseLayerOmitted() {
  // @ts-expect-error payload is required for a payload with required fields
  return useLayer(host, reqOpts).open();
}
void openReqUseLayerOmitted;

// `useStackHandles` returns the headless `{ states, getCall }` pair.
declare const handles: StackHandles;
export type _StackHandlesStates = Expect<
  Equal<(typeof handles)["states"]["current"], LayerState[]>
>;

declare const call: import("@stainless-code/layers").LayerCallContext<
  unknown,
  boolean
>;
declare const flow: MutationFlow<boolean>;
export type _MutationFlowPending = Expect<
  Equal<(typeof flow)["pending"], boolean>
>;
export type _MutationFlowRun = Expect<
  Equal<
    ReturnType<(typeof flow)["run"]>["orEnd"],
    (response: boolean) => Promise<void>
  >
>;
void useMutationFlow(host, call);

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

declare const group: ReturnType<typeof useLayerGroup>;
declare const groupOpen: (typeof group)["open"];
function openGroupTagged() {
  return groupOpen({ key: removeKey, payload: { title: "Remove?" } });
}
export type _LayerGroupOpenInfersResponse = Expect<
  Equal<Awaited<ReturnType<typeof openGroupTagged>>, boolean>
>;

declare const _appHook: ReturnType<typeof createStackHook>;
// `AppLayerProps<P, R>` threads the payload `P` and response `R` through.
type _AppLayerP = AppLayerProps<{ title: string }, boolean>;
export type _AppLayerPropsOpen = Expect<Equal<_AppLayerP["open"], boolean>>;
export type _AppLayerPropsPayload = Expect<
  Equal<_AppLayerP["payload"], { title: string }>
>;
export type _AppLayerPropsOnResolved = Expect<
  Equal<
    _AppLayerP["onResolved"],
    ((response: boolean | undefined) => void) | undefined
  >
>;

void client;
void _appHook;
void group;
void useStackHandles;

// The answer of `useLayer` keeps `undefined` and `null`. CI also runs this file against the
// published types, where the internal fields of `LayerOptions` are missing.
type Answer<H extends () => { open: (...args: never[]) => unknown }> = Awaited<
  ReturnType<ReturnType<H>["open"]>
>;
const orUndefined = () =>
  useLayer(
    host,
    layerOptions<{ title: string }, string | undefined>({ key: ["a"] }),
  );
const orNull = () =>
  useLayer(
    host,
    layerOptions<{ title: string }, string | null>({ key: ["a"] }),
  );
const oneOf = () =>
  useLayer(host, layerOptions<{ title: string }, "yes" | "no">({ key: ["a"] }));
const nothing = () =>
  useLayer(host, layerOptions<{ title: string }, void>({ key: ["a"] }));
const noAnswerType = () =>
  useLayer(host, layerOptions<{ title: string }>({ key: ["a"] }));
const noTypes = () => useLayer(host, layerOptions({ key: ["a"] }));
const inlineTagged = () =>
  useLayer(host, { key: layerKey<string | undefined>()(["a"]) });
const inlineSpread = () =>
  useLayer(host, {
    ...layerOptions<{ title: string }, string | undefined>({ key: ["a"] }),
    exitingDelay: 100,
  });
const inlinePlain = () => useLayer(host, { key: ["a"] });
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

/** The bound `AppLayer` takes typed options, and `onResolved` hears the answer. */
export function _boundAppLayerIsTyped(
  AppLayer: ReturnType<typeof createStackHook>["AppLayer"],
) {
  const options = layerOptions<{ title: string }, boolean>({
    key: ["a"],
    loadFn: ({ payload }) => payload.title,
  });
  let field: InstanceType<typeof AppLayer>;
  field = new AppLayer(host, {
    options,
    open: false,
    payload: { title: "a" },
    onResolved: (answer) => {
      const isAnswer: Equal<typeof answer, boolean | undefined> = true;
      void isAnswer;
    },
  });
  // @ts-expect-error not the payload of these options
  field = new AppLayer(host, { options, open: false, payload: 1 });
  return field;
}

// `layerOptions` takes the answer from the component, if its `call` names one.
declare class Typed extends LitElement {
  call: LayerCallContext<{ title: string }, boolean>;
}
declare class Untyped extends LitElement {}
const ofElement = () =>
  useLayer(host, layerOptions({ key: ["a"], component: Typed }));
const untypedElement = () =>
  useLayer(host, layerOptions({ key: ["a"], component: Untyped }));
export type _AnswerOfComponent = [
  Expect<Equal<Answer<typeof ofElement>, boolean>>,
  Expect<Equal<Answer<typeof untypedElement>, unknown>>,
];

export function _payloadOfComponent() {
  void ofElement().open({ title: "a" });
  // @ts-expect-error misspelled
  void ofElement().open({ titel: "a" });
  // @ts-expect-error missing
  void ofElement().open();
}
