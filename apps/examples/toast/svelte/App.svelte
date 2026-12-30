<script lang="ts">
  import {
    createLayer,
    setLayerClient,
    useStack,
  } from "@stainless-code/svelte-layers";
  import type { LayerCallContext } from "@stainless-code/svelte-layers";

  import { toast } from "./toast";
  import type { Message } from "./toast";
  import Toast from "./Toast.svelte";

  setLayerClient();
  const toasts = useStack({ stack: "toasts" });
  const { open } = createLayer(toast);
  let letters = $state(3);

  async function archive() {
    letters -= 1;
    const undo = await open({ text: "Letter archived" });
    if (undo) letters += 1;
  }
</script>

<button onclick={archive} disabled={letters === 0}>Archive a letter</button>
<p role="status">Letters in your inbox: {letters}.</p>

<div class="toasts" aria-live="polite">
  {#each toasts.current as layer (layer.id)}
    {@const call = toasts.callFor(layer)}
    {#if call}
      <Toast
        call={call as LayerCallContext<Message, boolean>}
        payload={layer.payload as Message}
      />
    {/if}
  {/each}
</div>
