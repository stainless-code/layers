import { createLayer, setLayerClient } from "@stainless-code/alpine-layers";
import { LayerClient, layerKey, layerOptions } from "@stainless-code/layers";

/** Invariant mutual-assignability check. */
export type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
export type Expect<T extends true> = T;

const client = new LayerClient();
setLayerClient(client);
const opts = layerOptions<{ title: string }, boolean>({
  stack: "modal",
  key: ["confirm"],
  exitingDelay: 0,
});
const handle = createLayer(opts, client);
const pending = handle.open({ title: "x" });
type OpenResult = Expect<Equal<typeof pending, Promise<boolean>>>;
export type _CreateLayerOpen = OpenResult;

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
