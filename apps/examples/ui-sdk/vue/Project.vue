<script setup lang="ts">
import { useLayer } from "@stainless-code/vue-layers";
import { ref } from "vue";

import { settings } from "./settings";

import "./styles.css";

const drawer = useLayer(settings);
const status = ref("The project is here.");

async function open() {
  const answer = await drawer.open({ project: "Website" });
  if (answer === "deleted") status.value = "The project is deleted.";
}
</script>

<template>
  <button @click="open">Settings</button>
  <p role="status">{{ status }}</p>
</template>
