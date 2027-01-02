import {
  defineStackElements,
  provideLayerClient,
  useLayer,
} from "@stainless-code/lit-layers";
import { html, LitElement } from "lit";
import { customElement, state } from "lit/decorators.js";

import { toast } from "./app-toast";

defineStackElements();

@customElement("letter-inbox")
export class LetterInbox extends LitElement {
  toast = useLayer(this, toast);
  @state() letters = 3;

  async archive() {
    this.letters -= 1;
    const undo = await this.toast.open({ text: "Letter archived" });
    if (undo) this.letters += 1;
  }

  render() {
    return html`
      <button ?disabled=${this.letters === 0} @click=${this.archive}>
        Archive a letter
      </button>
      <p role="status">Letters in your inbox: ${this.letters}.</p>
    `;
  }
}

@customElement("project-app")
export class ProjectApp extends LitElement {
  constructor() {
    super();
    provideLayerClient(this);
  }

  render() {
    return html`
      <letter-inbox></letter-inbox>
      <div class="toasts" aria-live="polite">
        <stack-outlet stack="toasts"></stack-outlet>
      </div>
    `;
  }
}
