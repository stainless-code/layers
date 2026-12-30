<script setup lang="ts">
import { useLayer } from "@stainless-code/vue-layers";
import { ref } from "vue";
import { onBeforeRouteLeave } from "vue-router";

import { leave } from "../../unsaved-changes/vue/leave";
import { drafts } from "./drafts";

const dialog = useLayer(leave);
const text = ref(drafts.saved);

onBeforeRouteLeave(async () => {
  if (text.value === drafts.saved) return true;
  const answer = await dialog.open(undefined);
  if (answer === "save") drafts.saved = text.value;
  return answer !== "stay";
});
</script>

<template>
  <label>Your letter <input v-model="text" /></label>
  <RouterLink to="/inbox">Inbox</RouterLink>
</template>
