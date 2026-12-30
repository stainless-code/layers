<script lang="ts">
  import type {
    LayerCallContext,
    LayerTransition,
  } from "@stainless-code/svelte-layers";

  import type { Chosen, Filter } from "./filter";

  let {
    call,
    payload,
    transition,
  }: {
    call: LayerCallContext<Chosen, Filter>;
    payload: Chosen;
    transition: LayerTransition;
  } = $props();

  function modal(drawer: HTMLDialogElement) {
    const opener = document.activeElement as HTMLElement | null;
    drawer.showModal();
    return () => opener?.focus();
  }

  function cancel(event: Event) {
    event.preventDefault();
    void call.end(payload.filter);
  }
</script>

<dialog
  {@attach modal}
  class="drawer"
  data-transition={transition}
  aria-label="Filter"
  oncancel={cancel}
>
  <h2>Filter</h2>
  <button onclick={() => call.end("all")}>All tasks</button>
  <button onclick={() => call.end("open")}>Open tasks</button>
  <button onclick={() => call.end("done")}>Done tasks</button>
</dialog>

<style>
  .drawer {
    width: min(20rem, 100vw);
    height: 100dvh;
    max-height: none;
    margin: 0 0 0 auto;
    transition: translate 250ms ease;
  }

  .drawer::backdrop {
    transition: opacity 250ms ease;
  }

  .drawer[data-transition="exiting"] {
    translate: 100% 0;
  }

  .drawer[data-transition="exiting"]::backdrop {
    opacity: 0;
  }

  @starting-style {
    .drawer {
      translate: 100% 0;
    }

    .drawer::backdrop {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .drawer,
    .drawer::backdrop {
      transition: none;
    }
  }
</style>
