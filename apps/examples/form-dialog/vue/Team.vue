<script setup lang="ts">
import { useLayer } from "@stainless-code/vue-layers";
import { ref } from "vue";

import { invite } from "./invite";

const dialog = useLayer(invite);
const status = ref("Nobody is invited yet.");

async function add() {
  const person = await dialog.open({ team: "Design" });
  if (person) status.value = `${person.email} is invited as ${person.role}.`;
}
</script>

<template>
  <button @click="add">Invite someone</button>
  <p role="status">{{ status }}</p>
</template>
