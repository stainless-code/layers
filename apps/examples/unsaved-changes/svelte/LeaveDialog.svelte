<script lang="ts">
  import type { LayerCallContext } from "@stainless-code/svelte-layers";

  import type { Answer } from "./leave";
  import Modal from "./Modal.svelte";

  let { call }: { call: LayerCallContext<undefined, Answer> } = $props();
</script>

<Modal title="Save your changes?" onclose={() => call.end("stay")}>
  <button onclick={() => call.end("stay")}>Stay here</button>
  <button onclick={() => call.end("discard")}>Don’t save</button>
  <button onclick={() => call.end("save")}>Save</button>
</Modal>
