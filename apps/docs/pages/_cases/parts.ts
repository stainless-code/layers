/** What the three cases share: the marked line, and what Layers holds right now. */
import type { LayerStack, LayerState } from "@stainless-code/layers";

import { client } from "./shown/layers";
import { make } from "./shown/make";

export const find = <T extends Element = HTMLElement>(
  selector: string,
  inside: ParentNode = document,
): T => inside.querySelector<T>(selector)!;

/** The prototype of a layer that says what it holds, for the one list below. */
export type State<P, R> = LayerState<P, R>;
export const isLeaving = ({ phase }: { phase: string }): boolean =>
  phase === "dismissed";

/** What stands at the end of the marked line. */
export const sayAt =
  (code: HTMLElement) =>
  (text: string, is: "" | "got" | "waits"): void => {
    const line = find("[data-marked]", code);
    line.dataset.is = is;
    find("em", line).textContent = text;
  };

/** Shows only what the stack says about itself. */
export const startList = <P, R>(
  list: HTMLElement,
  stack: LayerStack<P, R>,
  nameOf: (layer: State<P, R>) => string,
  signal: AbortSignal,
): void => {
  const rows = find("ul", list);
  const past: [action: string, count: number][] = [];
  const draw = (): void => {
    const layers = [...stack.getSnapshot(), ...stack.getQueuedSnapshot()];
    const isEmpty = layers.length === 0;
    rows.replaceChildren(
      ...(isEmpty
        ? [
            make`<li data-is="none"><em>Nothing is open, and no line waits.</em></li>`,
          ]
        : layers.map((layer) => {
            const is = isLeaving(layer)
              ? "leaving"
              : layer.phase === "queued"
                ? "in line"
                : "open";
            const number = layer.id.split("#").at(-1);
            return make`<li data-is="${is}"><code>${layer.key[0]} #${number}</code> <span>${is}</span> <em>${nameOf(layer)}</em></li>`;
          })),
    );
  };
  const stops = [
    stack.subscribe(draw),
    // The core names each change. Equal ones in a row are counted.
    client.subscribeNotify(({ stackId, action }) => {
      if (stackId !== stack.id) return;
      const last = past.at(-1);
      if (last?.[0] === action) last[1] += 1;
      else past.push([action, 1]);
      past.splice(0, past.length - 5);
      const words = past.map(([name, count]) =>
        count > 1 ? `${name} ×${count}` : name,
      );
      find(".past", list).textContent = `Just now: ${words.join(", ")}`;
    }),
  ];
  signal.addEventListener("abort", () => stops.forEach((stop) => stop()));
  draw();
};
