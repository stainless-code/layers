import type { FaceName, Faces } from "./code";
/** One line, many faces: the same open layer, drawn in another way. */
import { find, isLeaving, sayAt, startList } from "./parts";
import { bookings } from "./shown/bookings";
import { cancelBooking } from "./shown/cancel-booking";
import { dialog } from "./shown/faces/dialog";
import { drawer } from "./shown/faces/drawer";
import { terminal } from "./shown/faces/terminal";
import "./shown/faces/test";
import { toast } from "./shown/faces/toast";
import { confirm } from "./shown/layers";
import { make, raw } from "./shown/make";
import { runTests } from "./shown/runner";

const FACES: Faces = { dialog, drawer, toast, terminal };
const FIRST = 2047;

export const startFaces = (root: HTMLElement, signal: AbortSignal): void => {
  const stage = find(".stage", root);
  const app = find(".app", stage);
  const body = find(".body", stage);
  const outlet = find(".outlet", stage);
  const screen = find(".screen", stage);
  const picks = [...root.querySelectorAll<HTMLElement>("[data-face]")];
  const codes = [...root.querySelectorAll<HTMLElement>("[data-face-code]")];
  const say = sayAt(find("[data-caller]", root));
  const { stack } = confirm;
  const typed: string[] = [];

  let face: FaceName = "dialog";
  let drawn: { id: string; face: FaceName; element: HTMLElement } | undefined;
  /** A person opened it, so its first button gets the focus. */
  let isByHand = false;
  /** The booking whose button has to get the focus back. */
  let from = FIRST;

  const now = () => stack.getSnapshot().at(-1);
  const isOpen = (): boolean => {
    const layer = now();
    return layer !== undefined && !isLeaving(layer);
  };
  const print = (line: string): void => {
    typed.push(line);
    typed.splice(0, typed.length - 9);
  };

  const list = (): void => {
    const active = document.activeElement as HTMLElement | null;
    const focused = body.contains(active) ? active!.dataset.id : undefined;
    const rows = bookings.get().map(({ id, what, who, when, isCancelled }) => {
      const does = isCancelled ? "Book again" : "Cancel";
      return `<div class="row${isCancelled ? " off" : ""}"><span>${id}</span><b>${what}</b><span>${who}</span><span>${when}</span><button type="button" data-id="${id}" aria-label="${does} ${id}">${does}</button></div>`;
    });
    body.replaceChildren(make`<div class="rows">${raw(rows.join(""))}</div>`);
    if (focused) focusRow(Number(focused));
  };
  const focusRow = (id: number): void =>
    find(`[data-id="${id}"]`, body).focus({ preventScroll: true });

  const run = async (id: number): Promise<void> => {
    // Only one question at a time. The one before is answered with a no.
    if (isOpen()) await confirm.dismiss(false);
    from = id;
    say("waits", "waits");
    print(`$ hire cancel ${id}`);
    await cancelBooking(id);
    const { isCancelled } = bookings.find(id);
    print(`Booking ${id} ${isCancelled ? "is cancelled" : "stays"}.`);
    if (!signal.aborted) draw();
  };
  const runFirst = (): void => {
    bookings.restore(FIRST);
    void run(FIRST);
  };
  const again = (act: () => void): HTMLElement =>
    make`<button type="button" class="again" onclick=${act}>Run it again</button>`;

  const draw = (): void => {
    const layer = now();
    const isLive = isOpen();
    const isText = face === "terminal" || face === "test";
    app.hidden = isText;
    screen.hidden = !isText;
    app.inert = isLive && (face === "dialog" || face === "drawer");
    outlet.dataset.over = isLive ? face : "";

    if (layer && isLeaving(layer)) {
      say(`= ${String(layer.response)}`, "got");
      drawn?.element.classList.add("leaving");
      if (drawn?.element.contains(document.activeElement)) {
        if (face === "terminal") isByHand = true;
        else focusRow(from);
      }
    }
    if (!layer || drawn?.id !== layer.id || drawn.face !== face) {
      drawn?.element.remove();
      drawn = undefined;
    }
    if (isLive && !drawn && face !== "test") {
      const element = FACES[face](layer!.payload, (answer) => {
        void confirm.dismiss(answer);
      });
      element.addEventListener("keydown", ({ key }) => {
        if (key === "Escape") void confirm.dismiss(false);
      });
      drawn = { id: layer!.id, face, element };
      if (face !== "terminal") outlet.append(element);
    }
    if (face === "terminal") {
      const last =
        drawn && isLive
          ? drawn.element
          : again(() => {
              isByHand = true;
              runFirst();
            });
      screen.replaceChildren(make`<pre>${typed.join("\n")}</pre>`, last);
      if (isByHand && !isLive && !layer) {
        isByHand = false;
        last.focus({ preventScroll: true });
      }
    }
    if (isLive && drawn && isByHand) {
      isByHand = false;
      find("input, button", drawn.element).focus({ preventScroll: true });
    }
  };

  /** The test runs at once. A question from before gets its answer from code, too. */
  const test = async (): Promise<void> => {
    screen.replaceChildren(make`<p class="dim">$ bun test cancel-booking</p>`);
    const isGone = (): boolean => signal.aborted || face !== "test";
    if (isOpen()) {
      screen.append(
        make`<p class="dim">The question from before is still open. Code answers it: confirm.dismiss(true)</p>`,
      );
      await new Promise((resolve) => setTimeout(resolve, 900));
      if (isGone()) return;
      await confirm.dismiss(true);
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
    if (isGone()) return;
    bookings.restore(FIRST);
    const results = await runTests();
    if (isGone()) return;
    screen.append(
      ...results.map(({ error, milliseconds, name }) =>
        error
          ? make`<p class="bad">✗ ${name}: ${error}</p>`
          : make`<p class="good">✓ ${name} <span>${milliseconds.toFixed(1)} ms</span></p>`,
      ),
      make`<p class="large">Opened, asked, answered.<br>Nothing was drawn.</p>`,
      again(() => void test()),
    );
  };

  const choose = (next: FaceName): void => {
    if (next === face) return;
    face = next;
    for (const pick of picks)
      pick.setAttribute("aria-pressed", String(pick.dataset.face === face));
    for (const code of codes) code.hidden = code.dataset.faceCode !== face;
    draw();
    if (face === "test") void test();
    else if (!isOpen()) runFirst();
  };
  for (const pick of picks)
    pick.addEventListener("click", () => choose(pick.dataset.face as FaceName));
  body.addEventListener("click", ({ target }) => {
    const button = (target as Element).closest<HTMLElement>("[data-id]");
    if (!button) return;
    const id = Number(button.dataset.id);
    if (bookings.find(id).isCancelled) return bookings.restore(id);
    isByHand = true;
    void run(id);
  });

  const stops = [bookings.subscribe(list), stack.subscribe(draw)];
  signal.addEventListener("abort", () => stops.forEach((stop) => stop()));
  startList(
    find(".held", root),
    stack,
    () => "cancel-booking.ts waits for yes or no",
    signal,
  );
  list();
  draw();
  // It asks once by itself, so that there is something to change.
  const seen = new IntersectionObserver(
    (entries) => {
      if (!entries.at(-1)!.isIntersecting) return;
      seen.disconnect();
      if (stack.getSnapshot().length === 0) void run(FIRST);
    },
    { threshold: 0.3 },
  );
  seen.observe(stage);
  signal.addEventListener("abort", () => seen.disconnect());
};
