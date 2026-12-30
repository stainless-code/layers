<script setup lang="ts">
import { useLayer } from "@stainless-code/vue-layers";
import { ref } from "vue";

import { chooseFilter } from "./filter";
import type { Filter } from "./filter";

const drawer = useLayer(chooseFilter);
const filter = ref<Filter>("all");

async function choose() {
  filter.value = await drawer.open({ filter: filter.value });
}
</script>

<template>
  <button @click="choose">Filter</button>
  <p role="status">You see {{ filter }} tasks.</p>
</template>
