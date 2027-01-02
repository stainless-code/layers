import "@angular/compiler";
import { bootstrapApplication } from "@angular/platform-browser";
import { provideRouter, withHashLocation } from "@angular/router";

import { App, routes } from "./app";

document.querySelector("#app")!.append(document.createElement("app-root"));
await bootstrapApplication(App, {
  providers: [provideRouter(routes, withHashLocation())],
});
