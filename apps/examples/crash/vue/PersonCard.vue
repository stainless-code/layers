<script setup lang="ts">
import type { LayerComponentProps } from "@stainless-code/vue-layers";

defineProps<LayerComponentProps<{ name: string }, boolean>>();
</script>

<template>
  <dialog open aria-label="Person">
    <p>{{ payload.name.toUpperCase() }}</p>
    <button @click="call.end(true)">Close</button>
  </dialog>
</template>
