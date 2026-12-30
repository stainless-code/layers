<script lang="ts">
  import type { LayerCallContext } from "@stainless-code/svelte-layers";

  import type { Question } from "./confirm";

  let {
    call,
    payload,
  }: { call: LayerCallContext<Question, boolean>; payload: Question } =
    $props();

  const title = $props.id();

  function modal(dialog: HTMLDialogElement) {
    const opener = document.activeElement as HTMLElement | null;
    dialog.showModal();
    return () => opener?.focus();
  }

  function cancel(event: Event) {
    event.preventDefault();
    void call.end(false);
  }
</script>

<dialog {@attach modal} aria-labelledby={title} oncancel={cancel}>
  <h2 id={title}>{payload.title}</h2>
  <button onclick={() => call.end(false)}>Keep it</button>
  <button onclick={() => call.end(true)}>{payload.action}</button>
</dialog>
