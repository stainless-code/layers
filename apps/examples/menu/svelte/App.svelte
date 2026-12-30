<script lang="ts">
  import {
    createLayer,
    setLayerClient,
    useStack,
  } from "@stainless-code/svelte-layers";
  import type { LayerCallContext } from "@stainless-code/svelte-layers";
  import type { MouseEventHandler } from "svelte/elements";

  import { menu } from "./menu";
  import type { MenuProps } from "./menu";
  import Menu from "./Menu.svelte";

  setLayerClient();
  const layers = useStack();
  const { open } = createLayer(menu);
  let status = $state("Nothing chosen yet.");

  const choose: MouseEventHandler<HTMLButtonElement> = async (event) => {
    const choice = await open({
      button: event.currentTarget,
      items: ["Rename", "Copy", "Delete"],
    });
    status = choice ? `You chose ${choice}.` : "You closed the menu.";
  };
</script>

<button aria-haspopup="menu" onclick={choose}>Actions</button>
<p role="status">{status}</p>

{#each layers.current as layer (layer.id)}
  {@const call = layers.callFor(layer)}
  {#if call}
    <Menu
      call={call as LayerCallContext<MenuProps, string | undefined>}
      payload={layer.payload as MenuProps}
    />
  {/if}
{/each}
