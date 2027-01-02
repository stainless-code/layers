/** Starts the three cases, and leaves nothing open when the page goes. */
import { startExport } from "./export";
import { startFaces } from "./faces";
import { find } from "./parts";
import { card, confirm, undo } from "./shown/layers";
import { startUndo } from "./undo";

export const startCases = (page: HTMLElement): (() => void) => {
  const stopping = new AbortController();
  const { signal } = stopping;
  startFaces(find("#faces", page), signal);
  startExport(find("#export", page), find(".corner", page), signal);
  startUndo(find("#undo", page), signal);
  page.dataset.ready = "";
  return () => {
    stopping.abort();
    // Each line gets an answer that changes nothing.
    void confirm.stack.dismissAll(false, { mode: "force" });
    void card.stack.dismissAll(undefined, { mode: "force" });
    void undo.stack.dismissAll(true, { mode: "force" });
  };
};
