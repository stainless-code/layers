<script setup lang="ts">
import type { LayerComponentProps } from "@stainless-code/vue-layers";

interface Upload {
  file: string;
  percent: number;
}

defineProps<LayerComponentProps<Upload>>();
</script>

<template>
  <label class="toast">
    {{ payload.file }} <progress max="100" :value="payload.percent" />
  </label>
</template>
