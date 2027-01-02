/** Delete, with a way back: each toast has its own clock, and each line its own answer. */
import { find, isLeaving, sayAt, startList } from "./parts";
import { deleteFile } from "./shown/delete-file";
import { folder, removed } from "./shown/folder";
import { undo } from "./shown/layers";
import { make, raw } from "./shown/make";
import { drawStack } from "./shown/outlet";
import { undoToast } from "./shown/undo-toast";

export const startUndo = (root: HTMLElement, signal: AbortSignal): void => {
  const stage = find(".stage", root);
  const body = find(".body", stage);
  const outlet = find(".outlet", stage);
  const status = find("[data-status]", stage);
  const say = sayAt(find("[data-caller]", root));
  const { stack } = undo;

  const reset = (): void => {
    // The lines that wait get their files back, and then nothing is missing.
    void stack.dismissAll(true);
    folder.reset();
  };
  const buttons = (): HTMLElement[] => [
    ...body.querySelectorAll<HTMLElement>("button"),
  ];
  const list = (): void => {
    const before = document.activeElement as HTMLElement | null;
    const place = buttons().indexOf(before!);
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
    // Every change draws the list again. The focus stays at its file, or at its place.
    if (place === -1) return;
    const all = buttons();
    const same = all.find(
      ({ dataset }) => dataset.file === before!.dataset.file,
    );
    (same ?? all[Math.min(place, all.length - 1)])?.focus({
      preventScroll: true,
    });
  };

  body.addEventListener("click", ({ target }) => {
    const button = (target as Element).closest<HTMLElement>("[data-file]");
    if (!button) return;
    const name = button.dataset.file!;
    // Safari gives a button no focus when it is clicked.
    button.focus({ preventScroll: true });
    void deleteFile(name);
    status.textContent = `${name} deleted. You have 6 seconds to undo it.`;
  });
  /** Whether the last click or focus was in this case. Then the key is meant for it. */
  let isHere = false;
  const notice = ({ target }: Event): void => {
    isHere = stage.contains(target as Node);
  };
  document.addEventListener("pointerdown", notice, { signal });
  document.addEventListener("focusin", notice, { signal });
  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "z" || !(event.metaKey || event.ctrlKey)) return;
      if (!isHere || stack.getSnapshot().every(isLeaving)) return;
      event.preventDefault();
      void undo.dismiss(true);
    },
    { signal },
  );

  const update = (): void => {
    const layers = stack.getSnapshot();
    const open = layers.filter((layer) => !isLeaving(layer));
    const last = layers.findLast(isLeaving);
    // A toast that goes takes no focus with it.
    if (outlet.querySelector(".leaving :focus"))
      (
        outlet.querySelector<HTMLElement>(".toast:not(.leaving) button") ??
        buttons()[0]
      )?.focus({ preventScroll: true });
    if (open.length > 0)
      say(open.length > 1 ? `${open.length} wait` : "waits", "waits");
    else if (last) say(`= ${String(last.response)}`, "got");
  };

  const stops = [
    folder.subscribe(list),
    removed.subscribe(list),
    drawStack(stack, outlet, undoToast),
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
