// Import this once, in the file that starts your app in the browser.
window.addEventListener(
  "keydown",
  (event) => {
    if (event.key !== "Escape") return;
    if (!event.repeat && !event.isComposing) return;
    // Held down, or part of a word that somebody is typing: close nothing.
    event.preventDefault();
    event.stopImmediatePropagation();
  },
  { capture: true },
);
