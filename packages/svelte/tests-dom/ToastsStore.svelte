<script lang="ts">
  import type { LayerClient } from "@stainless-code/layers";

  import { setLayerClient, useStack } from "../src/store";

  let { client, stack }: { client: LayerClient; stack: string } = $props();

  setLayerClient(client);
  const states = useStack({ stack });
</script>

{#each $states as s (s.id)}
  <p>{s.payload}</p>
{/each}
