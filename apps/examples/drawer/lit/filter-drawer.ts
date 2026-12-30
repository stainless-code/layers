import { layerOptions } from "@stainless-code/lit-layers";
import type { LayerCallContext } from "@stainless-code/lit-layers";
import { css, html, LitElement } from "lit";
import { customElement, property, query } from "lit/decorators.js";

export type Filter = "all" | "open" | "done";

/** The element with the focus, also when it is inside of another element. */
function focused() {
  let element = document.activeElement;
  while (element?.shadowRoot?.activeElement) {
    element = element.shadowRoot.activeElement;
  }
  return element as HTMLElement | null;
}

@customElement("filter-drawer")
class FilterDrawer extends LitElement {
  static styles = css`
    .drawer {
      width: min(20rem, 100vw);
      height: 100dvh;
      max-height: none;
      margin: 0 0 0 auto;
      transition: translate 250ms ease;
    }

    .drawer::backdrop {
      transition: opacity 250ms ease;
    }

    .drawer[data-transition="exiting"] {
      translate: 100% 0;
    }

    .drawer[data-transition="exiting"]::backdrop {
      opacity: 0;
    }

    @starting-style {
      .drawer {
        translate: 100% 0;
      }

      .drawer::backdrop {
        opacity: 0;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .drawer,
      .drawer::backdrop {
        transition: none;
      }
    }
  `;

  @property({ attribute: false }) call!: LayerCallContext<
    { filter: Filter },
    Filter
  >;
  @property({ attribute: false }) payload!: { filter: Filter };
  @property({ attribute: false }) transition = "settled";
  @query("dialog") drawer!: HTMLDialogElement;
  opener = focused();

  firstUpdated() {
    this.drawer.showModal();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.opener?.focus();
  }

  cancel(event: Event) {
    event.preventDefault();
    void this.call.end(this.payload.filter);
  }

  render() {
    return html`
      <dialog
        class="drawer"
        aria-label="Filter"
        data-transition=${this.transition}
        @cancel=${this.cancel}
      >
        <h2>Filter</h2>
        <button @click=${() => this.call.end("all")}>All tasks</button>
        <button @click=${() => this.call.end("open")}>Open tasks</button>
        <button @click=${() => this.call.end("done")}>Done tasks</button>
      </dialog>
    `;
  }
}

export const chooseFilter = layerOptions<{ filter: Filter }, Filter>({
  key: ["filter"],
  component: FilterDrawer,
  exitingDelay: 250,
});
