import { layerOptions } from "@stainless-code/react-layers";
import type { LayerComponentProps } from "@stainless-code/react-layers";
import { useLayoutEffect, useRef } from "react";

import { popUp } from "./pop-up";

import "./menu.css";

interface MenuProps {
  button: HTMLButtonElement;
  items: string[];
}

function Menu({
  call,
  payload,
}: LayerComponentProps<MenuProps, string | undefined>) {
  const menu = useRef<HTMLDivElement>(null);

  useLayoutEffect(
    () => popUp(menu.current!, payload.button, () => void call.end(undefined)),
    [],
  );

  return (
    <div ref={menu} className="menu" popover="auto" role="menu">
      {payload.items.map((item) => (
        <button
          key={item}
          role="menuitem"
          tabIndex={-1}
          onClick={() => void call.end(item)}
        >
          {item}
        </button>
      ))}
    </div>
  );
}

export const menu = layerOptions({ key: ["menu"], component: Menu });
