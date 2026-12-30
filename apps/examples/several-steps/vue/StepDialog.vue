<script setup lang="ts">
import type { LayerComponentProps } from "@stainless-code/vue-layers";

import Modal from "./Modal.vue";
import type { Answer, Step } from "./step";

defineProps<LayerComponentProps<Step, Answer>>();
</script>

<template>
  <Modal :title="payload.title" @close="call.end('skip')">
    <p>{{ payload.text }}</p>
    <button @click="call.end('skip')">Skip the rest</button>
    <button @click="call.end('next')">Next</button>
  </Modal>
</template>
