<script lang="ts">
  import type { LayerCallContext } from "@stainless-code/svelte-layers";

  import Modal from "./Modal.svelte";
  import type { Answer, Step } from "./step";

  let {
    call,
    payload,
  }: { call: LayerCallContext<Step, Answer>; payload: Step } = $props();
</script>

<Modal title={payload.title} onclose={() => call.end("skip")}>
  <p>{payload.text}</p>
  <button onclick={() => call.end("skip")}>Skip the rest</button>
  <button onclick={() => call.end("next")}>Next</button>
</Modal>
