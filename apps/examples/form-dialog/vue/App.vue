<script setup lang="ts">
import { provideLayerClient, StackOutlet } from "@stainless-code/vue-layers";

import Team from "./Team.vue";

provideLayerClient();
</script>

<template>
  <Team />
  <StackOutlet />
</template>
