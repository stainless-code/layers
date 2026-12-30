<script lang="ts">
  import { createLayer, setLayerClient, useStack } from "@stainless-code/svelte-layers";
  import type { LayerCallContext } from "@stainless-code/svelte-layers";

  import Modal from "./Modal.svelte";
  import { photo } from "./photo";

  setLayerClient();
  const dialog = createLayer(photo);
  const layers = useStack();
  let id = $state(location.hash.slice(1));

  $effect(() => {
    if (!id) return;
    const { hash } = location;
    void dialog.open({ id }).then(() => {
      if (location.hash === hash) location.hash = "";
    });
    return () => void dialog.dismiss(undefined);
  });
</script>

<svelte:window onhashchange={() => (id = location.hash.slice(1))} />

<a href="#sunset">Sunset</a>

{#each layers.current as layer (layer.id)}
  {@const call = layers.callFor(layer) as LayerCallContext<unknown, void> | null}
  <Modal
    title={`Photo ${(layer.payload as { id: string }).id}`}
    onclose={() => void call?.end()}
  >
    <button onclick={() => void call?.end()}>Close</button>
  </Modal>
{/each}
