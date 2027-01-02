/** The export that carries on: two places on the page can show the same card. */
import { find, isLeaving, sayAt, startList } from "./parts";
import type { State } from "./parts";
import { exportInvoices } from "./shown/export-invoices";
import { card } from "./shown/layers";
import type { Export } from "./shown/layers";
import { make, raw } from "./shown/make";
import { TOTAL } from "./shown/write-csv";

const number = (value: number): string => value.toLocaleString("en-GB");

const PAGES: Record<string, { text: string; rows: readonly string[][] }> = {
  Invoices: {
    text: `December, ${number(TOTAL)} invoices`,
    rows: [
      ["K-100482", "Ashby", "31 m³", "£72.85"],
      ["K-100483", "Corran", "9 m³", "£21.15"],
      ["K-100484", "Elmside", "18 m³", "£42.30"],
      ["K-100485", "Hollin", "27 m³", "£63.45"],
    ],
  },
  Customers: {
    text: "Six towns",
    rows: [
      ["A. Brennan", "Ashby", "since 2011", "paid"],
      ["Corran School", "Corran", "since 1998", "paid"],
      ["D. Mbeki", "Elmside", "since 2020", "open"],
      ["Hollin Farm", "Hollin", "since 2004", "paid"],
    ],
  },
  Meters: {
    text: "Read every month",
    rows: [
      ["M-7731", "Ashby", "read 30 Dec", "fine"],
      ["M-7732", "Corran", "read 30 Dec", "fine"],
      ["M-7733", "Elmside", "read 28 Nov", "late"],
      ["M-7734", "Hollin", "read 29 Dec", "fine"],
    ],
  },
};

export const startExport = (
  root: HTMLElement,
  corner: HTMLElement,
  signal: AbortSignal,
): void => {
  const stage = find(".stage", root);
  const body = find(".body", stage);
  const outlet = find(".outlet", stage);
  const status = find("[data-status]", stage);
  const say = sayAt(find("[data-caller]", root));
  const { stack } = card;

  let page = "Invoices";
  let isAway = false;
  /** Where the focus goes once the next change is drawn. */
  let moveTo: "card" | "pill" | undefined;
  let shown: { id: string; isDone: boolean; element: HTMLElement } | undefined;

  const focusIn = (element: HTMLElement): void =>
    find("a, button:not(.close)", element).focus({ preventScroll: true });
  const pill = make`<button type="button" class="pill" hidden onclick=${() => {
    moveTo = "card";
    card.update({ isHidden: false });
  }}></button>`;
  const begin = make`<button type="button" class="sc-key main" onclick=${() => {
    if (!card.current) void exportInvoices("December");
  }}></button>`;
  const nav = make`<nav aria-label="Kestrel Bay Water">${raw(
    Object.keys(PAGES)
      .map(
        (name) => `<button type="button" data-page="${name}">${name}</button>`,
      )
      .join(""),
  )}</nav>`;
  find(".bar", stage).append(nav, pill);

  const view = (): void => {
    for (const button of nav.querySelectorAll<HTMLElement>("button"))
      button.setAttribute(
        "aria-current",
        button.dataset.page === page ? "page" : "false",
      );
    const { rows, text } = PAGES[page]!;
    const cells = rows.map(
      ([first, ...others]) =>
        `<div class="row"><b>${first}</b>${others.map((cell) => `<span>${cell}</span>`).join("")}</div>`,
    );
    body.replaceChildren(
      make`<div class="title"><div><h3>${page}</h3><p>${text}</p></div></div>`,
      make`<div class="rows four">${raw(cells.join(""))}</div>`,
    );
    if (page === "Invoices") find(".title", body).append(begin);
  };
  nav.addEventListener("click", ({ target }) => {
    page = (target as HTMLElement).dataset.page ?? page;
    view();
  });

  const draw = ({ payload }: State<Export, void>): HTMLElement => {
    const { file, month } = payload;
    const close = (): void => void card.dismiss();
    if (file)
      return make`<section class="card" aria-label="Export"><div><h4>The file is ready</h4><button type="button" class="close" aria-label="Close" onclick=${close}>✕</button></div><p>${file.name}, ${(file.size / 1024).toFixed(0)} kB</p><div class="acts"><a class="sc-key main" href="${file.url}" download="${file.name}">Save file</a></div></section>`;
    const hide = (): void => {
      moveTo = "pill";
      card.update({ isHidden: true });
    };
    return make`<section class="card" aria-label="Export"><div><h4>Exporting ${month}</h4><output aria-live="off"></output></div><div class="track" role="progressbar" aria-label="Export" aria-valuemin="0" aria-valuemax="100"><i></i></div><p></p><div class="acts"><button type="button" class="sc-key" onclick=${hide}>Hide</button><button type="button" class="sc-key" onclick=${close}>Cancel</button></div></section>`;
  };

  const update = (): void => {
    const layer = stack.getSnapshot().at(-1);
    const isLive = layer !== undefined && !isLeaving(layer);
    const isRunning = isLive && !layer.payload.file;
    begin.textContent = isRunning ? "Exporting…" : "Export all";
    // It keeps the focus, which a button that is `disabled` loses.
    begin.setAttribute("aria-disabled", String(isLive));
    if (!layer) {
      const hadFocus = shown?.element.contains(document.activeElement);
      shown?.element.remove();
      shown = undefined;
      pill.hidden = true;
      say("", "");
      if (hadFocus && begin.isConnected) begin.focus({ preventScroll: true });
      return;
    }
    const { done, file, isHidden = false, total } = layer.payload;
    const isDone = file !== undefined;
    const percent = Math.round((done / total) * 100);
    say(isDone ? "done" : `{ done: ${done} }`, isDone ? "got" : "waits");

    const place = isAway ? corner : outlet;
    if (!shown || shown.id !== layer.id || shown.isDone !== isDone) {
      const hadFocus = shown?.element.contains(document.activeElement);
      const element = draw(layer);
      // It grows out of the one before, and doesn't come in again.
      if (shown) element.classList.add("still");
      shown?.element.remove();
      shown = { id: layer.id, isDone, element };
      place.append(element);
      status.textContent = isDone
        ? "The export is ready."
        : "The export has started.";
      if (hadFocus) focusIn(element);
    }
    const { element } = shown;
    if (element.parentElement !== place) {
      element.classList.add("still");
      place.append(element);
    }
    element.hidden = isHidden && isLive;
    element.classList.toggle("leaving", !isLive);
    pill.hidden = !isHidden || !isLive;
    pill.textContent = isDone ? "File ready" : `Export ${percent} %`;
    if (moveTo === "pill") pill.focus({ preventScroll: true });
    if (moveTo === "card") focusIn(element);
    moveTo = undefined;
    if (isDone) return;
    find("output", element).textContent = `${percent} %`;
    find("i", element).style.scale = `${done / total} 1`;
    find(".track", element).setAttribute("aria-valuenow", String(percent));
    find("p", element).textContent = `${number(done)} of ${number(total)}`;
  };

  const stop = stack.subscribe(update);
  startList(
    find(".held", root),
    stack,
    ({ payload: { done, file, isHidden } }) =>
      `${file ? "has the file" : `done: ${number(done)}`}${isHidden ? ", hidden by you" : ""}`,
    signal,
  );
  view();
  update();
  // Out of sight here, the card goes to the corner of the page.
  const seen = new IntersectionObserver(
    (entries) => {
      isAway = !entries.at(-1)!.isIntersecting;
      if (!shown?.element.contains(document.activeElement)) update();
    },
    { threshold: 0.12 },
  );
  seen.observe(stage);
  signal.addEventListener("abort", () => {
    stop();
    seen.disconnect();
  });
};
