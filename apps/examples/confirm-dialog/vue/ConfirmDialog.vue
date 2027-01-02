<script setup lang="ts">
import type { LayerComponentProps } from "@stainless-code/vue-layers";
import { onBeforeUnmount, onMounted, useId, useTemplateRef } from "vue";

interface Question {
  title: string;
  action: string;
}

defineProps<LayerComponentProps<Question, boolean>>();

const dialog = useTemplateRef("dialog");
const title = useId();

onMounted(() => dialog.value?.showModal());
onBeforeUnmount(() => dialog.value?.close());
</script>

<template>
  <dialog
    ref="dialog"
    :aria-labelledby="title"
    @cancel.prevent="call.end(false)"
  >
    <h2 :id="title">{{ payload.title }}</h2>
    <button @click="call.end(false)">Keep it</button>
    <button @click="call.end(true)">{{ payload.action }}</button>
  </dialog>
</template>
