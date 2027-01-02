import { layerOptions } from "@stainless-code/lit-layers";
import type { LayerCallContext } from "@stainless-code/lit-layers";
import { css, html, LitElement } from "lit";
import { customElement, property, query } from "lit/decorators.js";

import { popUp } from "./pop-up";

interface MenuProps {
  button: HTMLButtonElement;
  items: string[];
}

@customElement("app-menu")
class AppMenu extends LitElement {
  @property({ attribute: false }) call!: LayerCallContext<
    MenuProps,
    string | undefined
  >;
  @property({ attribute: false }) payload!: MenuProps;
  @query(".menu") menu!: HTMLElement;
  hide?: () => void;

  static styles = css`
    .menu {
      position-area: bottom span-right;
      position-try-fallbacks: flip-block;
    }

    @supports (position-area: bottom) {
      .menu {
        inset: auto;
        margin: 0;
      }
    }

    .menu:popover-open {
      display: grid;
    }
  `;

  firstUpdated() {
    this.hide = popUp(
      this.menu,
      this.payload.button,
      () => void this.call.end(undefined),
    );
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.hide?.();
  }

  render() {
    return html`
      <div class="menu" popover="auto" role="menu">
        ${this.payload.items.map(
          (item) => html`
            <button
              role="menuitem"
              tabindex="-1"
              @click=${() => this.call.end(item)}
            >
              ${item}
            </button>
          `,
        )}
      </div>
    `;
  }
}

export const menu = layerOptions({ key: ["menu"], component: AppMenu });
