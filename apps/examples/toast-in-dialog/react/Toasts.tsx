import { StackOutlet } from "@stainless-code/react-layers";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { keepOnTop } from "./on-top";

export function Toasts() {
  const [place, setPlace] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const element = document.createElement("div");
    element.className = "toasts";
    element.ariaLive = "polite";
    setPlace(element);
    return keepOnTop(element);
  }, []);

  return place && createPortal(<StackOutlet stack="toasts" />, place);
}
