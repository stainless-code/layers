import {
  defineStackElements,
  LayerClient,
  provideLayerClient,
  useLayer,
} from "@stainless-code/lit-layers";
import { html, LitElement } from "lit";
import { customElement, state } from "lit/decorators.js";

import { step } from "./step-dialog";

defineStackElements();

const steps = [
  { title: "Welcome", text: "This is where your projects are." },
  { title: "Search", text: "Press / to find one." },
  { title: "Share", text: "Invite somebody with the button on top." },
];

@customElement("project-tour")
export class ProjectTour extends LitElement {
  dialog = useLayer(this, step);
  @state() status = "Three steps are waiting.";

  async start() {
    const answers = steps.map((payload) => this.dialog.open(payload));
    let seen = 0;
    for (const answer of answers) {
      if ((await answer) === "next") seen += 1;
      else await this.dialog.stack.dismissAll("skip");
    }
    this.status = `You saw ${seen} of ${steps.length} steps.`;
  }

  render() {
    return html`
      <button @click=${this.start}>Start the tour</button>
      <p role="status">${this.status}</p>
    `;
  }
}

@customElement("project-app")
export class ProjectApp extends LitElement {
  constructor() {
    super();
    provideLayerClient(
      this,
      new LayerClient({
        defaultStackOptions: { tour: { scope: { strategy: "serial" } } },
      }),
    );
  }

  render() {
    return html`
      <project-tour></project-tour>
      <stack-outlet stack="tour"></stack-outlet>
    `;
  }
}
