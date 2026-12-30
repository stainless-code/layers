<script setup lang="ts">
import type { LayerComponentProps } from "@stainless-code/vue-layers";

import type { Upload } from "./upload";

defineProps<LayerComponentProps<Upload>>();
</script>

<template>
  <label class="toast">
    {{ payload.file }} <progress max="100" :value="payload.percent" />
  </label>
</template>
