<script lang="ts">
  import {
    createLayer,
    setLayerClient,
    useStack,
  } from "@stainless-code/svelte-layers";
  import type { LayerCallContext } from "@stainless-code/svelte-layers";

  import { leave } from "./leave";
  import type { Answer } from "./leave";
  import LeaveDialog from "./LeaveDialog.svelte";

  setLayerClient();
  const layers = useStack();
  const dialog = createLayer(leave);
  let saved = $state("Dear Ada,");
  let text = $state("Dear Ada,");
  let isWriting = $state(true);

  async function goToInbox() {
    if (text !== saved) {
      const answer = await dialog.open(undefined);
      if (answer === "stay") return;
      if (answer === "save") saved = text;
      else text = saved;
    }
    isWriting = false;
  }
</script>

{#if isWriting}
  <label>Your letter <input bind:value={text} /></label>
  <button onclick={goToInbox}>Inbox</button>
{:else}
  <p role="status">In your inbox: {saved}</p>
  <button onclick={() => (isWriting = true)}>Write</button>
{/if}

{#each layers.current as layer (layer.id)}
  {@const call = layers.callFor(layer)}
  {#if call}
    <LeaveDialog call={call as LayerCallContext<undefined, Answer>} />
  {/if}
{/each}
