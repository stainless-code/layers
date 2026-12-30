/** Shows a menu at its button and listens to the keyboard. It returns the way back. */
export function popUp(
  menu: HTMLElement,
  button: HTMLButtonElement,
  onClose: () => void,
): () => void {
  const listening = new AbortController();
  const { signal } = listening;

  // Escape and a click somewhere else close it: the browser does that, and says so here.
  menu.addEventListener(
    "toggle",
    ({ newState }) => {
      if (newState === "closed") onClose();
      else button.popoverTargetElement = menu;
    },
    { signal },
  );

  // A second click on the button closes the menu too, and must not open the next one.
  button.addEventListener(
    "click",
    (event) => {
      event.preventDefault();
      event.stopImmediatePropagation();
      menu.hidePopover();
    },
    { capture: true, signal },
  );

  menu.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Tab") return menu.hidePopover();
      const items = [...menu.querySelectorAll("button")];
      const now = items.findIndex((item) => item.matches(":focus"));
      const next = {
        ArrowDown: (now + 1) % items.length,
        ArrowUp: now - 1,
        Home: 0,
        End: -1,
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      items.at(next)?.focus();
    },
    { signal },
  );

  // Safari doesn't focus a button by itself, and the focus comes back to where it was.
  button.focus();
  menu.showPopover({ source: button });
  menu.querySelector("button")?.focus();

  return () => {
    listening.abort();
    button.popoverTargetElement = null;
    if (menu.isConnected) menu.hidePopover();
    if (document.activeElement === document.body) button.focus();
  };
}
