/**
 * `validate` with the schema libraries that people use. Compiled, never executed: by
 * `typecheck`, and on the oldest and the newest TypeScript by `typecheck:versions`.
 */
import { layerOptions, useLayer } from "@stainless-code/react-layers";
import type {
  LayerClient,
  LayerComponentProps,
} from "@stainless-code/react-layers";
import { type } from "arktype";
import * as v from "valibot";
import * as yup from "yup";
import { z as z3 } from "zod-3";
import { z as z4 } from "zod-4";

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;

declare const client: LayerClient;
declare function Confirm(
  props: LayerComponentProps<{ id: number }, boolean>,
): null;

export function _zod3() {
  const validate = z3.object({ id: z3.number() });

  const alone = useLayer(layerOptions({ key: ["a"], validate }));
  void alone.open({ id: 1 });
  // @ts-expect-error not the payload
  void alone.open({ id: true });

  const confirm = layerOptions({ key: ["a"], component: Confirm, validate });
  const handle = useLayer(confirm);
  const answer = handle.open({ id: 1 });
  const isAnswer: Equal<typeof answer, Promise<boolean>> = true;
  // @ts-expect-error not the payload
  void handle.open({ id: true });
  const opened = client.open({ ...confirm, payload: { id: 1 } });
  const isOpened: Equal<typeof opened, Promise<boolean>> = true;

  const loading = useLayer(
    layerOptions({
      key: ["a"],
      component: Confirm,
      validate,
      loadFn: ({ payload }) => ({ name: payload.id.toFixed() }),
    }),
  );
  const loaded = loading.open({ id: 1 });
  const isLoaded: Equal<typeof loaded, Promise<boolean>> = true;
  const data = loading.top?.data;
  const isData: Equal<typeof data, { name: string } | undefined> = true;

  const inline = useLayer({ key: ["a"], validate, loadFn: async () => [1] });
  void inline.open({ id: 1 });
  return [isAnswer, isOpened, isLoaded, isData, inline.top?.data?.length];
}

export function _zod4() {
  const validate = z4.object({ id: z4.number() });

  const alone = useLayer(layerOptions({ key: ["a"], validate }));
  void alone.open({ id: 1 });
  // @ts-expect-error not the payload
  void alone.open({ id: true });

  const confirm = layerOptions({ key: ["a"], component: Confirm, validate });
  const handle = useLayer(confirm);
  const answer = handle.open({ id: 1 });
  const isAnswer: Equal<typeof answer, Promise<boolean>> = true;
  // @ts-expect-error not the payload
  void handle.open({ id: true });
  const opened = client.open({ ...confirm, payload: { id: 1 } });
  const isOpened: Equal<typeof opened, Promise<boolean>> = true;

  const loading = useLayer(
    layerOptions({
      key: ["a"],
      component: Confirm,
      validate,
      loadFn: ({ payload }) => ({ name: payload.id.toFixed() }),
    }),
  );
  const loaded = loading.open({ id: 1 });
  const isLoaded: Equal<typeof loaded, Promise<boolean>> = true;
  const data = loading.top?.data;
  const isData: Equal<typeof data, { name: string } | undefined> = true;

  const inline = useLayer({ key: ["a"], validate, loadFn: async () => [1] });
  void inline.open({ id: 1 });
  return [isAnswer, isOpened, isLoaded, isData, inline.top?.data?.length];
}

export function _valibot() {
  const validate = v.object({ id: v.number() });

  const alone = useLayer(layerOptions({ key: ["a"], validate }));
  void alone.open({ id: 1 });
  // @ts-expect-error not the payload
  void alone.open({ id: true });

  const confirm = layerOptions({ key: ["a"], component: Confirm, validate });
  const handle = useLayer(confirm);
  const answer = handle.open({ id: 1 });
  const isAnswer: Equal<typeof answer, Promise<boolean>> = true;
  // @ts-expect-error not the payload
  void handle.open({ id: true });
  const opened = client.open({ ...confirm, payload: { id: 1 } });
  const isOpened: Equal<typeof opened, Promise<boolean>> = true;

  const loading = useLayer(
    layerOptions({
      key: ["a"],
      component: Confirm,
      validate,
      loadFn: ({ payload }) => ({ name: payload.id.toFixed() }),
    }),
  );
  const loaded = loading.open({ id: 1 });
  const isLoaded: Equal<typeof loaded, Promise<boolean>> = true;
  const data = loading.top?.data;
  const isData: Equal<typeof data, { name: string } | undefined> = true;

  const inline = useLayer({ key: ["a"], validate, loadFn: async () => [1] });
  void inline.open({ id: 1 });
  return [isAnswer, isOpened, isLoaded, isData, inline.top?.data?.length];
}

export function _arktype() {
  const validate = type({ id: "number" });

  const alone = useLayer(layerOptions({ key: ["a"], validate }));
  void alone.open({ id: 1 });
  // @ts-expect-error not the payload
  void alone.open({ id: true });

  const confirm = layerOptions({ key: ["a"], component: Confirm, validate });
  const handle = useLayer(confirm);
  const answer = handle.open({ id: 1 });
  const isAnswer: Equal<typeof answer, Promise<boolean>> = true;
  // @ts-expect-error not the payload
  void handle.open({ id: true });
  const opened = client.open({ ...confirm, payload: { id: 1 } });
  const isOpened: Equal<typeof opened, Promise<boolean>> = true;

  const loading = useLayer(
    layerOptions({
      key: ["a"],
      component: Confirm,
      validate,
      // Its schemas are functions too, so without the type `payload` could be
      // an `ArkErrors`.
      loadFn: ({ payload }: { payload: { id: number } }) => ({
        name: payload.id.toFixed(),
      }),
    }),
  );
  const loaded = loading.open({ id: 1 });
  const isLoaded: Equal<typeof loaded, Promise<boolean>> = true;
  const data = loading.top?.data;
  const isData: Equal<typeof data, { name: string } | undefined> = true;

  return [isAnswer, isOpened, isLoaded, isData];
}

export function _yup() {
  const validate = yup.object({ id: yup.number().required() });

  const alone = useLayer(layerOptions({ key: ["a"], validate }));
  void alone.open({ id: 1 });
  // @ts-expect-error not the payload
  void alone.open({ id: true });

  const confirm = layerOptions({ key: ["a"], component: Confirm, validate });
  const handle = useLayer(confirm);
  const answer = handle.open({ id: 1 });
  const isAnswer: Equal<typeof answer, Promise<boolean>> = true;
  // @ts-expect-error not the payload
  void handle.open({ id: true });
  const opened = client.open({ ...confirm, payload: { id: 1 } });
  const isOpened: Equal<typeof opened, Promise<boolean>> = true;

  const loading = useLayer(
    layerOptions({
      key: ["a"],
      component: Confirm,
      validate,
      loadFn: ({ payload }) => ({ name: payload.id.toFixed() }),
    }),
  );
  const loaded = loading.open({ id: 1 });
  const isLoaded: Equal<typeof loaded, Promise<boolean>> = true;
  const data = loading.top?.data;
  const isData: Equal<typeof data, { name: string } | undefined> = true;

  const inline = useLayer({ key: ["a"], validate, loadFn: async () => [1] });
  void inline.open({ id: 1 });
  return [isAnswer, isOpened, isLoaded, isData, inline.top?.data?.length];
}
