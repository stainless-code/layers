<script lang="ts">
  import { callFor, createLayer, setLayerClient } from "@stainless-code/svelte-layers/store";
  import type { LayerCallContext, LayerState } from "@stainless-code/svelte-layers/store";

  import { confirm } from "./confirm";
  import type { Question } from "./confirm";
  import ConfirmDialog from "./ConfirmDialog.svelte";

  const client = setLayerClient();
  const { open, state: layers } = createLayer(confirm);
  let status = "The project is here.";

  const callOf = (layer: LayerState<Question, boolean>) =>
    callFor(client, "default", layer as LayerState) as LayerCallContext<Question, boolean>;

  async function remove() {
    const ok = await open({
      title: "Delete this project?",
      action: "Delete",
    });
    status = ok ? "The project is deleted." : "You kept the project.";
  }
</script>

<button on:click={remove}>Delete project</button>
<p role="status">{status}</p>

{#each $layers as layer (layer.id)}
  <ConfirmDialog call={callOf(layer)} payload={layer.payload} />
{/each}
