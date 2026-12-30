<script lang="ts">
  import {
    createLayer,
    setLayerClient,
    useStack,
  } from "@stainless-code/svelte-layers";
  import type { LayerCallContext } from "@stainless-code/svelte-layers";

  import { invite } from "./invite";
  import type { Invitation, Team } from "./invite";
  import InviteDialog from "./InviteDialog.svelte";

  setLayerClient();
  const layers = useStack();
  const dialog = createLayer(invite);
  let status = $state("Nobody is invited yet.");

  async function add() {
    const person = await dialog.open({ team: "Design" });
    if (person) status = `${person.email} is invited as ${person.role}.`;
  }
</script>

<button onclick={add}>Invite someone</button>
<p role="status">{status}</p>

{#each layers.current as layer (layer.id)}
  {@const call = layers.callFor(layer)}
  {#if call}
    <InviteDialog
      call={call as LayerCallContext<Team, Invitation | undefined>}
      payload={layer.payload as Team}
    />
  {/if}
{/each}
