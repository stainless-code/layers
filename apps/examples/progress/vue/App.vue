<script setup lang="ts">
import { provideLayerClient, StackOutlet } from "@stainless-code/vue-layers";

import Files from "./Files.vue";

provideLayerClient();
</script>

<template>
  <Files />
  <div class="toasts" aria-live="polite">
    <StackOutlet stack="toasts" />
  </div>
</template>
