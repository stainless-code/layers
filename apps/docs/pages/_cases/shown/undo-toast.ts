import type { LayerState } from "@stainless-code/layers";

import { undo } from "./layers";
import type { Undo } from "./layers";
import { make } from "./make";

type Toast = Pick<LayerState<Undo, boolean>, "id" | "payload">;

/** Has the clock. It stands still while you point at the toast or are in it. */
export const undoToast = ({ id, payload }: Toast): HTMLElement => {
  const { text, time } = payload;
  let left = time;
  let since = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const end = (answer: boolean): void => {
    clearTimeout(timer);
    void undo.dismiss(answer, { id });
  };
  const go = (): void => {
    clearTimeout(timer);
    since = performance.now();
    timer = setTimeout(() => end(false), left);
    toast.classList.remove("held-still");
  };
  const stop = (): void => {
    if (toast.classList.contains("held-still")) return;
    clearTimeout(timer);
    left -= performance.now() - since;
    toast.classList.add("held-still");
  };
  const release = (): void => {
    const isBusy =
      toast.matches(":hover") || toast.contains(document.activeElement);
    const isGone = !toast.isConnected || toast.classList.contains("leaving");
    if (!isBusy && !isGone) go();
  };

  const toast = make`
    <section class="toast undo" role="group" aria-label="${text}">
      <p>${text}</p>
      <button type="button" onclick=${() => end(true)}>Undo</button>
      <i></i>
    </section>`;
  toast.style.setProperty("--time", `${time}ms`);
  toast.addEventListener("pointerenter", stop);
  toast.addEventListener("focusin", stop);
  toast.addEventListener("pointerleave", release);
  toast.addEventListener("focusout", () => setTimeout(release));
  go();
  return toast;
};
