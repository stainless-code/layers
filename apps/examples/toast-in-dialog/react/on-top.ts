/** Keeps an element inside of the dialog on top, or in the page when none is open. */
export function keepOnTop(element: HTMLElement): () => void {
  const move = () => {
    const dialogs = document.querySelectorAll("dialog:modal");
    const place = [...dialogs].at(-1) ?? document.body;
    if (element.parentElement !== place) place.append(element);
  };

  move();
  // It runs before the browser paints, so nobody sees the element jump.
  const observer = new MutationObserver(move);
  observer.observe(document.body, {
    attributeFilter: ["open"],
    childList: true,
    subtree: true,
  });
  return () => {
    observer.disconnect();
    element.remove();
  };
}
