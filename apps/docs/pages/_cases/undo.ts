/** Delete, with a way back: each toast has its own clock, and each line its own answer. */
import { find, isLeaving, sayAt, startList } from "./parts";
import type { State } from "./parts";
import { deleteFile } from "./shown/delete-file";
import { folder, removed } from "./shown/folder";
import { undo } from "./shown/layers";
import type { Undo } from "./shown/layers";
import { make, raw } from "./shown/make";

/** The clock of a toast. It stands still while somebody points at it or is in it. */
const drawToast = ({ id, payload }: State<Undo, boolean>): HTMLElement => {
  let left = payload.time;
  let since = performance.now();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const end = (answer: boolean): void => {
    clearTimeout(timer);
    void undo.dismiss(answer, { id });
  };
  const go = (): void => {
    clearTimeout(timer);
    since = performance.now();
    timer = setTimeout(() => end(false), left);
    element.classList.remove("held-still");
  };
  const stop = (): void => {
    if (element.classList.contains("held-still")) return;
    clearTimeout(timer);
    left -= performance.now() - since;
    element.classList.add("held-still");
  };
  const release = (): void => {
    const isBusy =
      element.matches(":hover") || element.contains(document.activeElement);
    const isGone =
      !element.isConnected || element.classList.contains("leaving");
    if (!isBusy && !isGone) go();
  };
  const element = make`<section class="toast undo" role="group" aria-label="${payload.text}"><p>${payload.text}</p><button type="button" onclick=${() => end(true)}>Undo</button><i></i></section>`;
  element.style.setProperty("--time", `${payload.time}ms`);
  element.addEventListener("pointerenter", stop);
  element.addEventListener("focusin", stop);
  element.addEventListener("pointerleave", release);
  element.addEventListener("focusout", () => setTimeout(release));
  go();
  return element;
};

export const startUndo = (root: HTMLElement, signal: AbortSignal): void => {
  const stage = find(".stage", root);
  const body = find(".body", stage);
  const outlet = find(".outlet", stage);
  const status = find("[data-status]", stage);
  const say = sayAt(find("[data-caller]", root));
  const { stack } = undo;
  const drawn = new Map<string, HTMLElement>();

  const reset = (): void => {
    // The lines that wait get their files back, and then nothing is missing.
    void stack.dismissAll(true);
    folder.reset();
  };
  const list = (): void => {
    const files = folder.get().filter(({ isHidden }) => !isHidden);
    const gone = removed.get().length;
    const rows = files.map(
      ({ changed, kind, name, size }) =>
        `<div class="row"><b>${name}</b><span>${kind}</span><span>${size}</span><span>${changed}</span><button type="button" data-file="${name}" aria-label="Delete ${name}">Delete</button></div>`,
    );
    body.replaceChildren(
      make`<div class="title"><div><h3>Mill House</h3><p>${files.length} ${files.length === 1 ? "file" : "files"}</p></div><p class="server"><b>Server</b>${gone > 0 ? `deleted ${gone}` : "nothing deleted"}</p></div>`,
      make`<div class="rows files">${raw(rows.join("") || '<p class="none">The folder is empty.</p>')}</div>`,
    );
    if (gone > 0 || files.length === 0)
      find(".title", body).append(
        make`<button type="button" class="sc-key" onclick=${reset}>Put all back</button>`,
      );
  };

  body.addEventListener("click", ({ target }) => {
    const button = (target as Element).closest<HTMLElement>("[data-file]");
    if (!button) return;
    const name = button.dataset.file!;
    const before = [...body.querySelectorAll("[data-file]")].indexOf(button);
    void deleteFile(name);
    status.textContent = `${name} deleted. You have 6 seconds to undo it.`;
    const others = [...body.querySelectorAll<HTMLElement>("[data-file]")];
    const next =
      others[Math.min(before, others.length - 1)] ??
      outlet.querySelector<HTMLElement>("button");
    next?.focus({ preventScroll: true });
  });
  stage.addEventListener("keydown", (event) => {
    if (event.key !== "z" || !(event.metaKey || event.ctrlKey)) return;
    event.preventDefault();
    void undo.dismiss(true);
  });

  const update = (): void => {
    const layers = stack.getSnapshot();
    const open = layers.filter((layer) => !isLeaving(layer));
    const last = layers.findLast(isLeaving);
    for (const [id, element] of drawn) {
      if (layers.some((layer) => layer.id === id)) continue;
      const hadFocus = element.contains(document.activeElement);
      element.remove();
      drawn.delete(id);
      if (hadFocus)
        (
          outlet.querySelector<HTMLElement>("button") ??
          body.querySelector<HTMLElement>("button")
        )?.focus({ preventScroll: true });
    }
    for (const layer of layers) {
      let element = drawn.get(layer.id);
      if (!element) {
        element = drawToast(layer);
        drawn.set(layer.id, element);
        outlet.append(element);
      }
      element.classList.toggle("leaving", isLeaving(layer));
    }
    if (open.length > 0)
      say(open.length > 1 ? `${open.length} wait` : "waits", "waits");
    else if (last) say(`= ${String(last.response)}`, "got");
  };

  const stops = [
    folder.subscribe(list),
    removed.subscribe(list),
    stack.subscribe(update),
  ];
  signal.addEventListener("abort", () => stops.forEach((stop) => stop()));
  startList(
    find(".held", root),
    stack,
    ({ payload }) => `${payload.text.replace(" deleted", "")}, its line waits`,
    signal,
  );
  list();
  update();
};
