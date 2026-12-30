<script lang="ts">
  import type { Snippet } from "svelte";

  let {
    title,
    onclose,
    children,
  }: { title: string; onclose: () => void; children: Snippet } = $props();

  const id = $props.id();

  function modal(dialog: HTMLDialogElement) {
    const opener = document.activeElement as HTMLElement | null;
    dialog.showModal();
    return () => opener?.focus();
  }

  function cancel(event: Event) {
    event.preventDefault();
    onclose();
  }
</script>

<dialog {@attach modal} aria-labelledby={id} oncancel={cancel}>
  <h2 {id}>{title}</h2>
  {@render children()}
</dialog>
