import { layerKey } from "@stainless-code/layers";
import type {
  LayerCallContext,
  LayerState,
  StandardSchemaV1,
} from "@stainless-code/layers";
/**
 * Svelte runes adapter type-level inference tests. Compiled by `tsc --noEmit`
 * as part of the src program; never executed. Registered as a knip entry so its
 * exports are not flagged.
 */
import type { MutationFlow } from "@stainless-code/svelte-layers";
import {
  createLayer,
  createLayerState,
  layerOptions,
  useLayerGroup,
  useMutationFlow,
  useStack,
} from "@stainless-code/svelte-layers";

/** Invariant mutual-assignability check. */
export type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
export type Expect<T extends true> = T;

const removeKey = layerKey<boolean>()(["confirm", "remove"]);

declare const call: LayerCallContext<void, boolean>;

function _useMutationFlowShape() {
  return useMutationFlow(call);
}
export type _UseMutationFlowShape = Expect<
  Equal<ReturnType<typeof _useMutationFlowShape>, MutationFlow<boolean>>
>;
export type _MutationFlowPending = Expect<
  Equal<MutationFlow<boolean>["pending"], boolean>
>;
export type _MutationFlowRun = Expect<
  Equal<
    MutationFlow<boolean>["run"],
    (fn: () => Promise<void> | void) => {
      orEnd: (response: boolean) => Promise<void>;
    }
  >
>;
void useMutationFlow(call);

declare const group: ReturnType<typeof useLayerGroup>;
declare const groupOpen: (typeof group)["open"];
function openGroupTagged() {
  return groupOpen({ key: removeKey, payload: { title: "Remove?" } });
}
export type _LayerGroupOpenInfersResponse = Expect<
  Equal<Awaited<ReturnType<typeof openGroupTagged>>, boolean>
>;
void group;

declare const nSelector: (states: LayerState[]) => { n: number };
function useStackDefault() {
  return useStack({ stack: "s" });
}
export type _UseStackDefaultLayerStates = Expect<
  Equal<ReturnType<typeof useStackDefault>["current"], LayerState[]>
>;
function useStackWithSelect() {
  return useStack({ stack: "s", select: nSelector });
}
export type _UseStackSelectorFlows = Expect<
  Equal<ReturnType<typeof useStackWithSelect>["current"], { n: number }>
>;

function useLayerStateTagged() {
  return createLayerState({ key: removeKey });
}
type _SvelteCreateLayerStateTagged = ReturnType<typeof useLayerStateTagged>;
export type _CreateLayerStateInfersResponse = Expect<
  Equal<
    _SvelteCreateLayerStateTagged["current"],
    LayerState<unknown, boolean, Error, unknown>[]
  >
>;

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

function useValidatedLayer() {
  return createLayer(validatedConfirm);
}
export type _ValidatedCreateLayerOpenAcceptsInput = Expect<
  Equal<
    Parameters<ReturnType<typeof useValidatedLayer>["open"]>[0],
    { id: string }
  >
>;
export type _ValidatedCreateLayerStatePayload = Expect<
  Equal<
    ReturnType<typeof useValidatedLayer>["state"][number]["payload"],
    { id: number }
  >
>;

const voidOpts = layerOptions<void, boolean>({ key: ["void"] });
function useVoidLayer() {
  return createLayer(voidOpts);
}
function openVoidCreateLayerOmitted() {
  return useVoidLayer().open();
}
void openVoidCreateLayerOmitted;

// The answer of `createLayer` keeps `undefined` and `null`. CI also runs this file against the
// published types, where the internal fields of `LayerOptions` are missing.
type Answer<H extends () => { open: (...args: never[]) => unknown }> = Awaited<
  ReturnType<ReturnType<H>["open"]>
>;
const orUndefined = () =>
  createLayer(
    layerOptions<{ title: string }, string | undefined>({ key: ["a"] }),
  );
const orNull = () =>
  createLayer(layerOptions<{ title: string }, string | null>({ key: ["a"] }));
const oneOf = () =>
  createLayer(layerOptions<{ title: string }, "yes" | "no">({ key: ["a"] }));
const nothing = () =>
  createLayer(layerOptions<{ title: string }, void>({ key: ["a"] }));
const noAnswerType = () =>
  createLayer(layerOptions<{ title: string }>({ key: ["a"] }));
const noTypes = () => createLayer(layerOptions({ key: ["a"] }));
const inlineTagged = () =>
  createLayer({ key: layerKey<string | undefined>()(["a"]) });
const inlineSpread = () =>
  createLayer({
    ...layerOptions<{ title: string }, string | undefined>({ key: ["a"] }),
    exitingDelay: 100,
  });
const inlinePlain = () => createLayer({ key: ["a"] });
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
