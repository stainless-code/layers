<script setup lang="ts">
import { provideLayerClient, StackOutlet } from "@stainless-code/vue-layers";

import Letter from "./Letter.vue";

provideLayerClient();
</script>

<template>
  <Letter />
  <StackOutlet />
</template>
