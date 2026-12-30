import {
  defineStackElements,
  provideLayerClient,
  useLayer,
} from "@stainless-code/lit-layers";
import { html, LitElement } from "lit";
import { customElement, state } from "lit/decorators.js";

import { leave } from "./leave-dialog";

defineStackElements();

@customElement("letter-editor")
export class LetterEditor extends LitElement {
  dialog = useLayer(this, leave);
  @state() saved = "Dear Ada,";
  @state() text = "Dear Ada,";
  @state() isWriting = true;

  async goToInbox() {
    if (this.text !== this.saved) {
      const answer = await this.dialog.open(undefined);
      if (answer === "stay") return;
      if (answer === "save") this.saved = this.text;
      else this.text = this.saved;
    }
    this.isWriting = false;
  }

  write(event: InputEvent) {
    this.text = (event.target as HTMLInputElement).value;
  }

  render() {
    if (!this.isWriting) {
      return html`
        <p role="status">In your inbox: ${this.saved}</p>
        <button @click=${() => (this.isWriting = true)}>Write</button>
      `;
    }
    return html`
      <label>
        Your letter <input .value=${this.text} @input=${this.write} />
      </label>
      <button @click=${this.goToInbox}>Inbox</button>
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
      <letter-editor></letter-editor>
      <stack-outlet></stack-outlet>
    `;
  }
}
