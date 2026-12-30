<script setup lang="ts">
import { provideLayerClient, StackOutlet } from "@stainless-code/vue-layers";

import Tasks from "./Tasks.vue";

provideLayerClient();
</script>

<template>
  <Tasks />
  <StackOutlet />
</template>
