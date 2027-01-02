<script lang="ts">
  import { createLayer, setLayerClient, useStack } from "@stainless-code/svelte-layers";
  import type { LayerCallContext } from "@stainless-code/svelte-layers";

  import { confirm } from "./confirm";
  import type { Question } from "./confirm";
  import ConfirmDialog from "./ConfirmDialog.svelte";

  setLayerClient();
  const layers = useStack();
  const dialog = createLayer(confirm);
  let status = $state("The project is here.");

  async function remove() {
    const ok = await dialog.open({
      title: "Delete this project?",
      action: "Delete",
    });
    status = ok ? "The project is deleted." : "You kept the project.";
  }
</script>

<button onclick={remove}>Delete project</button>
<p role="status">{status}</p>

{#each layers.current as layer (layer.id)}
  {@const call = layers.callFor(layer)}
  {#if call}
    <ConfirmDialog
      call={call as LayerCallContext<Question, boolean>}
      payload={layer.payload as Question}
    />
  {/if}
{/each}
