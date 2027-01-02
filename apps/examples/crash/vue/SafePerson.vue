<script setup lang="ts">
import type { LayerComponentProps } from "@stainless-code/vue-layers";
import { onErrorCaptured } from "vue";

import PersonCard from "./PersonCard.vue";

const props = defineProps<LayerComponentProps<{ name: string }, boolean>>();

onErrorCaptured(() => {
  void props.call.end(false, { force: true });
  return false;
});
</script>

<template>
  <PersonCard v-bind="props" />
</template>
