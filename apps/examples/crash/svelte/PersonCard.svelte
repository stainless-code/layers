<script lang="ts">
  import type { LayerCallContext } from "@stainless-code/svelte-layers";

  let {
    call,
    payload,
  }: { call: LayerCallContext<{ name: string }, boolean>; payload: { name: string } } =
    $props();
</script>

<dialog open aria-label="Person">
  <p>{payload.name.toUpperCase()}</p>
  <button onclick={() => call.end(true)}>Close</button>
</dialog>
