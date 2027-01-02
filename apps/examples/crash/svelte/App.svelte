<script lang="ts">
  import {
    createLayer,
    setLayerClient,
    useStack,
  } from "@stainless-code/svelte-layers";
  import type { LayerCallContext } from "@stainless-code/svelte-layers";

  import { person, unprotected } from "./person";
  import PersonCard from "./PersonCard.svelte";

  // What a server sends when nobody has checked it.
  const broken = {} as { name: string };

  setLayerClient();
  const layers = useStack();
  const safe = createLayer(person);
  const unsafe = createLayer(unprotected);
  let status = $state("Nobody asked yet.");

  async function show(answer: Promise<boolean>) {
    status = "Waiting.";
    status = (await answer) ? "You saw it." : "It couldn’t be shown.";
  }
</script>

<button onclick={() => show(safe.open({ name: "Ada" }))}>Ada</button>
<button onclick={() => show(safe.open(broken))}>Protected</button>
<button onclick={() => show(unsafe.open(broken))}>Unprotected</button>
<p role="status">{status}</p>

{#each layers.current as layer (layer.id)}
  {@const call = layers.callFor(layer) as
    | LayerCallContext<{ name: string }, boolean>
    | undefined}
  {#if call && layer.key[0] === "unprotected"}
    <PersonCard {call} payload={layer.payload as { name: string }} />
  {:else if call}
    <svelte:boundary onerror={() => call.end(false, { force: true })}>
      <PersonCard {call} payload={layer.payload as { name: string }} />
      {#snippet failed()}{/snippet}
    </svelte:boundary>
  {/if}
{/each}
