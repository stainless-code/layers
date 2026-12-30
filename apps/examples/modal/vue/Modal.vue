<script setup lang="ts">
import { onBeforeUnmount, onMounted, useId, useTemplateRef } from "vue";

defineProps<{ title: string }>();
const emit = defineEmits<{ close: [] }>();

const dialog = useTemplateRef("dialog");
const id = useId();

onMounted(() => dialog.value?.showModal());
onBeforeUnmount(() => dialog.value?.close());

function cancel(event: Event) {
  // A dialog or a file field inside of this one sends it, too.
  if (event.target !== event.currentTarget) return;
  if (!event.cancelable) return;
  event.preventDefault();
  emit("close");
}

// The browser can be stopped once. When it closes the dialog anyway, open it again and ask.
function closed() {
  if (!dialog.value || dialog.value.open) return;
  dialog.value.showModal();
  emit("close");
}
</script>

<template>
  <dialog ref="dialog" :aria-labelledby="id" @cancel="cancel" @close="closed">
    <h2 :id="id">{{ title }}</h2>
    <slot />
  </dialog>
</template>
