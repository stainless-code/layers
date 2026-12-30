<script lang="ts">
  import type { LayerCallContext } from "@stainless-code/svelte-layers";

  import type { Message } from "./toast";

  let {
    call,
    payload,
  }: { call: LayerCallContext<Message, boolean>; payload: Message } = $props();

  let isHeld = $state(false);

  // `call` is read when the time is over. Read before, a second toast would start the
  // time of the first one again.
  $effect(() => {
    if (isHeld) return;
    const timer = setTimeout(() => call.end(false), 5000);
    return () => clearTimeout(timer);
  });
</script>

<div
  class="toast"
  role="group"
  onpointerenter={() => (isHeld = true)}
  onpointerleave={() => (isHeld = false)}
  onfocusin={() => (isHeld = true)}
  onfocusout={() => (isHeld = false)}
>
  {payload.text}
  <button onclick={() => call.end(true)}>Undo</button>
</div>
