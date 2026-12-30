import { layerOptions } from "@stainless-code/solid-layers";
import type { LayerComponentProps } from "@stainless-code/solid-layers";
import { For, onCleanup, onMount } from "solid-js";

import { popUp } from "./pop-up";

import "./menu.css";

interface MenuProps {
  button: HTMLButtonElement;
  items: string[];
}

function Menu(props: LayerComponentProps<MenuProps, string | undefined>) {
  let menu!: HTMLDivElement;

  onMount(() => {
    const { call, payload } = props;
    onCleanup(popUp(menu, payload.button, () => void call.end(undefined)));
  });

  return (
    <div ref={menu} class="menu" popover="auto" role="menu">
      <For each={props.payload.items}>
        {(item) => (
          <button
            role="menuitem"
            tabIndex={-1}
            onClick={() => void props.call.end(item)}
          >
            {item}
          </button>
        )}
      </For>
    </div>
  );
}

export const menu = layerOptions({ key: ["menu"], component: Menu });
