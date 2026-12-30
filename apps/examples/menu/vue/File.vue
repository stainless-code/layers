<script setup lang="ts">
import { useLayer } from "@stainless-code/vue-layers";
import { ref } from "vue";

import { menu } from "./menu";

const { open } = useLayer(menu);
const status = ref("Nothing chosen yet.");

async function choose(event: MouseEvent) {
  const choice = await open({
    button: event.currentTarget as HTMLButtonElement,
    items: ["Rename", "Copy", "Delete"],
  });
  status.value = choice ? `You chose ${choice}.` : "You closed the menu.";
}
</script>

<template>
  <button aria-haspopup="menu" @click="choose">Actions</button>
  <p role="status">{{ status }}</p>
</template>
