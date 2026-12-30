<script setup lang="ts">
import { useLayer } from "@stainless-code/vue-layers";
import { ref } from "vue";

import { confirm } from "./confirm";

const dialog = useLayer(confirm);
const status = ref("The project is here.");

async function remove() {
  const ok = await dialog.open({
    title: "Delete this project?",
    action: "Delete",
  });
  status.value = ok ? "The project is deleted." : "You kept the project.";
}
</script>

<template>
  <button @click="remove">Delete project</button>
  <p role="status">{{ status }}</p>
</template>
