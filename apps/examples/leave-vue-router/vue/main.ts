import { createApp } from "vue";
import { createRouter, createWebHashHistory } from "vue-router";

import App from "./App.vue";
import Inbox from "./Inbox.vue";
import Letter from "./Letter.vue";

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: "/", component: Letter },
    { path: "/inbox", component: Inbox },
  ],
});

createApp(App).use(router).mount("#app");
