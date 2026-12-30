<script setup lang="ts">
import { provideLayerClient, StackOutlet } from "@stainless-code/vue-layers";

import File from "./File.vue";

provideLayerClient();
</script>

<template>
  <File />
  <StackOutlet />
</template>
