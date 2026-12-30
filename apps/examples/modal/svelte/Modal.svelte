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
    // A dialog or a file field inside of this one sends it, too.
    if (event.target !== event.currentTarget) return;
    if (!event.cancelable) return;
    event.preventDefault();
    onclose();
  }

  // The browser can be stopped once. When it closes the dialog anyway, open it again and ask.
  function closed({ currentTarget }: { currentTarget: HTMLDialogElement }) {
    if (!currentTarget.isConnected || currentTarget.open) return;
    currentTarget.showModal();
    onclose();
  }
</script>

<dialog {@attach modal} aria-labelledby={id} oncancel={cancel} onclose={closed}>
  <h2 {id}>{title}</h2>
  {@render children()}
</dialog>
