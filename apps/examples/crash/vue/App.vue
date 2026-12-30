<script setup lang="ts">
import { provideLayerClient, StackOutlet } from "@stainless-code/vue-layers";

import People from "./People.vue";

provideLayerClient();
</script>

<template>
  <People />
  <StackOutlet />
</template>
