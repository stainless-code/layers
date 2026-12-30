<script lang="ts">
  import { callFor, createLayer, setLayerClient, useStack } from "@stainless-code/svelte-layers/store";
  import type { LayerCallContext } from "@stainless-code/svelte-layers/store";

  import { confirm } from "./confirm";
  import type { Question } from "./confirm";
  import ConfirmDialog from "./ConfirmDialog.svelte";

  const client = setLayerClient();
  const layers = useStack();
  const dialog = createLayer(confirm);
  let status = "The project is here.";

  async function remove() {
    const ok = await dialog.open({
      title: "Delete this project?",
      action: "Delete",
    });
    status = ok ? "The project is deleted." : "You kept the project.";
  }
</script>

<button on:click={remove}>Delete project</button>
<p role="status">{status}</p>

{#each $layers as layer (layer.id)}
  {@const call = callFor(client, "default", layer)}
  {#if call}
    <ConfirmDialog
      call={call as LayerCallContext<Question, boolean>}
      payload={layer.payload as Question}
    />
  {/if}
{/each}
