import {
  defineStackElements,
  layerOptions,
  provideLayerClient,
  useLayer,
} from "@stainless-code/lit-layers";
import type { LayerCallContext } from "@stainless-code/lit-layers";
import { html, LitElement } from "lit";
import { customElement, property, state } from "lit/decorators.js";

defineStackElements();

@customElement("person-card")
class PersonCard extends LitElement {
  @property({ attribute: false }) call!: LayerCallContext<
    { name: string },
    boolean
  >;
  @property({ attribute: false }) payload!: { name: string };

  render() {
    return html`<dialog open aria-label="Person">
      <p>${this.payload.name.toUpperCase()}</p>
      <button @click=${() => this.call.end(true)}>Close</button>
    </dialog>`;
  }
}

const person = layerOptions({ key: ["person"], component: PersonCard });

@customElement("app-people")
export class AppPeople extends LitElement {
  person = useLayer(this, person);
  @state() status = "Nobody asked yet.";

  async show(name?: string) {
    this.status = "Waiting.";
    const seen = await this.person.open({ name } as { name: string });
    this.status = seen ? "You saw it." : "It couldn’t be shown.";
  }

  render() {
    return html`
      <button @click=${() => this.show("Ada")}>Ada</button>
      <button @click=${() => this.show()}>Unprotected</button>
      <p role="status">${this.status}</p>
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
    return html`<app-people></app-people><stack-outlet></stack-outlet>`;
  }
}
