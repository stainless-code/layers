import type { StackNotifyEvent } from "@stainless-code/layers";
import type { JSX } from "solid-js";
import { createContext, createEffect, onCleanup, useContext } from "solid-js";
import { createStore, produce } from "solid-js/store";

import { seedAttachedLayerClient } from "./attach";
import { layersEventClient } from "./event-client";

interface StackSnapshot {
  event: StackNotifyEvent;
}

interface LayersDevtoolsStore {
  stackIds: string[];
  selectedStackId: string | null;
  snapshotsByStackId: Record<string, StackSnapshot>;
}

function createEmptyLayersDevtoolsStore(): LayersDevtoolsStore {
  return {
    stackIds: [],
    selectedStackId: null,
    snapshotsByStackId: {},
  };
}

const LayersDevtoolsContext = createContext<
  [LayersDevtoolsStore, (fn: (draft: LayersDevtoolsStore) => void) => void]
>([createEmptyLayersDevtoolsStore(), () => {}]);

export function LayersContextProvider(props: { children: JSX.Element }) {
  const [store, setStore] = createStore<LayersDevtoolsStore>(
    createEmptyLayersDevtoolsStore(),
  );

  createEffect(() => {
    const cleanups: Array<() => void> = [];

    cleanups.push(
      layersEventClient.on("stack-registry", (e) => {
        const stackIds = e.payload.stackIds;
        setStore(
          produce((draft) => {
            draft.stackIds = stackIds;
            if (
              draft.selectedStackId !== null &&
              !stackIds.includes(draft.selectedStackId)
            ) {
              draft.selectedStackId = stackIds[0] ?? null;
            } else if (draft.selectedStackId === null && stackIds.length > 0) {
              draft.selectedStackId = stackIds[0] ?? null;
            }
          }),
        );
      }),
    );

    cleanups.push(
      layersEventClient.on("stack-state", (e) => {
        const event = e.payload;
        setStore(
          produce((draft) => {
            draft.snapshotsByStackId[event.stackId] = { event };
            if (!draft.stackIds.includes(event.stackId)) {
              draft.stackIds.push(event.stackId);
            }
            if (draft.selectedStackId === null) {
              draft.selectedStackId = event.stackId;
            }
          }),
        );
      }),
    );

    // The content of the panel loads after the client was attached.
    seedAttachedLayerClient();

    onCleanup(() => {
      for (const cleanup of cleanups) {
        cleanup();
      }
    });
  });

  return (
    <LayersDevtoolsContext.Provider
      value={[store, (fn) => setStore(produce(fn))]}
    >
      {props.children}
    </LayersDevtoolsContext.Provider>
  );
}

export function useLayersDevtoolsStore(): LayersDevtoolsStore {
  const [store] = useContext(LayersDevtoolsContext);
  return store;
}

export function useSetSelectedStackId(): (stackId: string) => void {
  const [, setStore] = useContext(LayersDevtoolsContext);
  return (stackId: string) => {
    setStore(
      produce((draft) => {
        draft.selectedStackId = stackId;
      }),
    );
  };
}
