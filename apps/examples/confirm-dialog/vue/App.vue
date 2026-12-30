<script setup lang="ts">
import { provideLayerClient, StackOutlet } from "@stainless-code/vue-layers";

import Project from "./Project.vue";

provideLayerClient();
</script>

<template>
  <Project />
  <StackOutlet />
</template>
