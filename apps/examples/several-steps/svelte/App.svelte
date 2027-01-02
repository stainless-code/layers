<script lang="ts">
  import {
    createLayer,
    LayerClient,
    setLayerClient,
    useStack,
  } from "@stainless-code/svelte-layers";
  import type { LayerCallContext } from "@stainless-code/svelte-layers";

  import { step } from "./step";
  import type { Answer, Step } from "./step";
  import StepDialog from "./StepDialog.svelte";

  const steps = [
    { title: "Welcome", text: "This is where your projects are." },
    { title: "Search", text: "Press / to find one." },
    { title: "Share", text: "Invite somebody with the button on top." },
  ];

  setLayerClient(
    new LayerClient({
      defaultStackOptions: { tour: { scope: { strategy: "serial" } } },
    }),
  );
  const tour = useStack({ stack: "tour" });
  const dialog = createLayer(step);
  let status = $state("Three steps are waiting.");

  async function start() {
    const answers = steps.map((payload) => dialog.open(payload));
    let seen = 0;
    for (const answer of answers) {
      if ((await answer) === "next") seen += 1;
      else await dialog.stack.dismissAll("skip");
    }
    status = `You saw ${seen} of ${steps.length} steps.`;
  }
</script>

<button onclick={start}>Start the tour</button>
<p role="status">{status}</p>

{#each tour.current as layer (layer.id)}
  {@const call = tour.callFor(layer)}
  {#if call}
    <StepDialog
      call={call as LayerCallContext<Step, Answer>}
      payload={layer.payload as Step}
    />
  {/if}
{/each}
