<script setup lang="ts">
import { drafts } from "./drafts";
</script>

<template>
  <p role="status">In your inbox: {{ drafts.saved }}</p>
  <RouterLink to="/">Write</RouterLink>
</template>
