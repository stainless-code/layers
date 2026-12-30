<script lang="ts">
  import {
    createLayer,
    setLayerClient,
    useStack,
  } from "@stainless-code/svelte-layers";
  import type { LayerCallContext } from "@stainless-code/svelte-layers";

  import { chooseFilter } from "./filter";
  import type { Chosen, Filter } from "./filter";
  import FilterDrawer from "./FilterDrawer.svelte";

  setLayerClient();
  const layers = useStack();
  const drawer = createLayer(chooseFilter);
  let filter = $state<Filter>("all");

  async function choose() {
    filter = await drawer.open({ filter });
  }
</script>

<button onclick={choose}>Filter</button>
<p role="status">You see {filter} tasks.</p>

{#each layers.current as layer (layer.id)}
  {@const call = layers.callFor(layer)}
  {#if call}
    <FilterDrawer
      call={call as LayerCallContext<Chosen, Filter>}
      payload={layer.payload as Chosen}
      transition={layer.transition}
    />
  {/if}
{/each}
