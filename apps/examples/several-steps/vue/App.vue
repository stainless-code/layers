<script setup lang="ts">
import {
  LayerClient,
  provideLayerClient,
  StackOutlet,
} from "@stainless-code/vue-layers";

import Tour from "./Tour.vue";

provideLayerClient(
  new LayerClient({
    defaultStackOptions: { tour: { scope: { strategy: "serial" } } },
  }),
);
</script>

<template>
  <Tour />
  <StackOutlet stack="tour" />
</template>
