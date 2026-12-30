<script lang="ts">
  import type { LayerClient } from "@stainless-code/layers";

  import { setLayerClient, useStack } from "../src/index";

  let { client, stack }: { client: LayerClient; stack: string } = $props();

  setLayerClient(client);
  const states = useStack({ stack });
</script>

{#each states.current as s (s.id)}
  <p>{s.payload}</p>
{/each}
