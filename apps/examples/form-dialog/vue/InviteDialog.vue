<script setup lang="ts">
import type { LayerComponentProps } from "@stainless-code/vue-layers";
import { ref } from "vue";

import Modal from "./Modal.vue";

interface Invitation {
  email: string;
  role: string;
}

defineProps<LayerComponentProps<{ team: string }, Invitation | undefined>>();

const email = ref("");
const role = ref("Reader");
</script>

<template>
  <Modal :title="`Invite to ${payload.team}`" @close="call.end()">
    <form @submit.prevent="call.end({ email, role })">
      <label>Email <input v-model="email" type="email" required /></label>
      <label>
        Role
        <select v-model="role">
          <option>Reader</option>
          <option>Editor</option>
        </select>
      </label>
      <button type="button" @click="call.end()">Cancel</button>
      <button>Invite</button>
    </form>
  </Modal>
</template>
