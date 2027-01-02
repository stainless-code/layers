<script setup lang="ts">
import type { LayerComponentProps } from "@stainless-code/vue-layers";

import Modal from "./Modal.vue";

type Answer = "save" | "discard" | "stay";

defineProps<LayerComponentProps<void, Answer>>();
</script>

<template>
  <Modal title="Save your changes?" @close="call.end('stay')">
    <button @click="call.end('stay')">Stay here</button>
    <button @click="call.end('discard')">Don’t save</button>
    <button @click="call.end('save')">Save</button>
  </Modal>
</template>
