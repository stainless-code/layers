<script lang="ts">
  import type { LayerCallContext } from "@stainless-code/svelte-layers/store";

  import type { Question } from "./confirm";

  export let call: LayerCallContext<Question, boolean>;
  export let payload: Question;

  function modal(dialog: HTMLDialogElement) {
    const opener = document.activeElement as HTMLElement | null;
    dialog.showModal();
    return { destroy: () => opener?.focus() };
  }
</script>

<dialog
  use:modal
  aria-label={payload.title}
  on:cancel|preventDefault={() => call.end(false)}
>
  <h2>{payload.title}</h2>
  <button on:click={() => call.end(false)}>Keep it</button>
  <button on:click={() => call.end(true)}>{payload.action}</button>
</dialog>
