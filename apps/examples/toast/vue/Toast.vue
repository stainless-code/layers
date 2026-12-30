<script setup lang="ts">
import type { LayerComponentProps } from "@stainless-code/vue-layers";
import { ref, watchEffect } from "vue";

const props = defineProps<LayerComponentProps<{ text: string }, boolean>>();
const isHeld = ref(false);

// `call` is read when the time is over. Read before, a second toast would start the time
// of the first one again.
watchEffect((onCleanup) => {
  if (isHeld.value) return;
  const timer = setTimeout(() => props.call.end(false), 5000);
  onCleanup(() => clearTimeout(timer));
});
</script>

<template>
  <div
    class="toast"
    @pointerenter="isHeld = true"
    @pointerleave="isHeld = false"
    @focusin="isHeld = true"
    @focusout="isHeld = false"
  >
    {{ payload.text }}
    <button @click="call.end(true)">Undo</button>
  </div>
</template>
