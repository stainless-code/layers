<script lang="ts">
  import type { LayerCallContext } from "@stainless-code/svelte-layers";

  import type { MenuProps } from "./menu";
  import { popUp } from "./pop-up";

  import "./menu.css";

  let {
    call,
    payload,
  }: {
    call: LayerCallContext<MenuProps, string | undefined>;
    payload: MenuProps;
  } = $props();

  const show = (menu: HTMLElement) =>
    popUp(menu, payload.button, () => void call.end(undefined));
</script>

<div {@attach show} class="menu" popover="auto" role="menu" tabindex="-1">
  {#each payload.items as item (item)}
    <button role="menuitem" tabindex="-1" onclick={() => call.end(item)}>
      {item}
    </button>
  {/each}
</div>
