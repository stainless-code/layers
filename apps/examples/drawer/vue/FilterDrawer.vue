<script setup lang="ts">
import type { LayerComponentProps } from "@stainless-code/vue-layers";
import { onBeforeUnmount, onMounted, useTemplateRef } from "vue";

import type { Filter } from "./filter";

defineProps<LayerComponentProps<{ filter: Filter }, Filter>>();

const drawer = useTemplateRef("drawer");
onMounted(() => drawer.value?.showModal());
onBeforeUnmount(() => drawer.value?.close());
</script>

<template>
  <dialog
    ref="drawer"
    class="drawer"
    :data-transition="transition"
    aria-label="Filter"
    @cancel.prevent="call.end(payload.filter)"
  >
    <h2>Filter</h2>
    <button @click="call.end('all')">All tasks</button>
    <button @click="call.end('open')">Open tasks</button>
    <button @click="call.end('done')">Done tasks</button>
  </dialog>
</template>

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
