<script setup lang="ts">
import { provideLayerClient, StackOutlet } from "@stainless-code/vue-layers";

import Inbox from "./Inbox.vue";

provideLayerClient();
</script>

<template>
  <Inbox />
  <div class="toasts" aria-live="polite">
    <StackOutlet stack="toasts" />
  </div>
</template>
