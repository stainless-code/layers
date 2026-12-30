/**
 * The rules that always hold in Layers, and the judge that holds one history against them.
 * The judge reads only facts that anybody outside Layers can see, and knows nothing of how
 * it works. The players are `play.ts` for the core, and the React adapter's own laws test.
 * docs/architecture.md § The rules that always hold. Test-only; not published.
 */
import { keySignature } from "../src/index";

const ARCHITECTURE = "docs/architecture.md";
const GLOSSARY = "docs/glossary.md";

/** Each rule, with the words that promise it, and where they are. */
export const LAWS = {
  answered: [
    "resolved by `dismiss`, or rejected by `loadFn` / validation / `cancelAll`",
    GLOSSARY,
  ],
  shown: ["activate when the occupant leaves", ARCHITECTURE],
  serial: ["one occupying layer at a time", ARCHITECTURE],
  refused: [
    "layer stays open; caller re-issues after confirming",
    ARCHITECTURE,
  ],
  said: ["Return `true` if dismissed, `false` if vetoed", GLOSSARY],
  asked: ["dedupes to the in-flight promise", ARCHITECTURE],
  forced: ["`force` wins immediately", ARCHITECTURE],
  over: ["the question is over", ARCHITECTURE],
  children: ["`cancelAll`s that layer's registered child stacks", ARCHITECTURE],
  // A child that is opened after its parent has gone is turned away: its `open` rejects
  // with `LayerCancelledError` (`parentDismiss`), and it is never shown.
  turnedAway: [
    "a child stack owned by a parent layer and tied to its lifetime",
    GLOSSARY,
  ],
  gone: ["a late answer changes nothing", ARCHITECTURE],
  shared: [
    "A layer stays as long as an `AppLayer` shows it, and the last one to let go closes it",
    ARCHITECTURE,
  ],
  silent: [
    "when this component lets go while another `AppLayer` still shows the layer",
    "packages/react/src/index.tsx",
  ],
  latest: ["it has the payload of the one that opened it last", ARCHITECTURE],
  reached: ["replaces its payload instead of stacking", GLOSSARY],
  retried: ["loads again, and the call gets its own promise", GLOSSARY],
  cached: ["re-opening the same key skips `loadFn`", ARCHITECTURE],
  exiting: [
    "goes straight to `exiting` and stays there until it is removed",
    ARCHITECTURE,
  ],
  watched: ["subscribes to a stack's snapshot", ARCHITECTURE],
  reported: [
    "An error does not reach the core",
    "packages/core/src/notifyManager.ts",
  ],
} as const;

export type Law = keyof typeof LAWS;

/** A layer as a subscriber of its stack sees it. `v` is the number in its payload. */
export interface Seen {
  id: string;
  key: string;
  phase: string;
  transition: string;
  dismissing: boolean;
  v?: number;
  data?: unknown;
}
export interface View {
  mounted: Seen[];
  waiting: Seen[];
}
export type Views = Record<string, View>;

export function viewOf(
  // Not `LayerStack`: the React player's is the published one, which is another type.
  stack: Record<"getSnapshot" | "getQueuedSnapshot", () => readonly unknown[]>,
): View {
  const seen = (s: any): Seen => ({
    id: s.id,
    key: keySignature(s.key),
    phase: s.phase,
    transition: s.transition,
    dismissing: s.dismissing,
    v: s.payload?.v,
    data: s.data,
  });
  return {
    mounted: stack.getSnapshot().map(seen),
    waiting: stack.getQueuedSnapshot().map(seen),
  };
}

export type Fact =
  /** `advances`: a layer whose load fails is taken out. */
  | {
      is: "stack";
      stack: string;
      serial: boolean;
      advances?: boolean;
      /** For how many ms a layer that has left keeps its data for the next one with its key. */
      keeps?: number;
      parent?: string;
    }
  /** `open` or `upsert` has returned a promise for `layer`. */
  /**
   * `loads`: its `loadFn` is one that has to run, or the cache has to stand in.
   * `isLate`: the parent of its group had gone already when it was called.
   * `load` names its `loadFn`. `isAlone`: no subscriber acts in the middle of the call.
   */
  | {
      is: "call";
      call: number;
      stack: string;
      layer: string;
      exit: number;
      loads?: boolean;
      isLate?: boolean;
      load?: number;
      isAlone?: boolean;
      /** The key it was opened with, for a layer that may have left already. */
      key?: string;
    }
  /** A `loadFn` is called. */
  | { is: "loading"; load: number }
  | { is: "settled"; call: number; answer?: unknown; error?: string }
  | { is: "failed"; layer: string; error: string }
  /** A load of `layer`, which has `key`, has returned `data`. */
  | { is: "loaded"; layer: string; key: string; data: unknown }
  /**
   * Somebody asks `layers` to close. `force` skips blockers, `cancel` rejects, and `byApp`
   * means that an `AppLayer` has let go, not that somebody wants it closed.
   */
  | {
      is: "close";
      close: number;
      layers: string[];
      answer?: number;
      force?: boolean;
      cancel?: boolean;
      byApp?: boolean;
      /** It takes what waits out of the queue, without mounting it. */
      drains?: boolean;
      /** `dismissAll` also takes what comes into the stack before it is done. */
      sweeps?: string;
      /** A blocker makes it, the one that is asked question `from`. */
      from?: number;
      /** That blocker's answer waits for it. */
      waits?: boolean;
      /** The blocker had awaited something first, or was asked after another one. */
      isAfterAwait?: boolean;
    }
  | { is: "done"; close: number; result?: boolean }
  /** `blocker` tells them apart, where one of them can close a layer. */
  | {
      is: "asked";
      ask: number;
      layer: string;
      isGone: boolean;
      blocker?: number;
    }
  /** A listener has thrown, and then its error has shown up where an app can see it. */
  | { is: "threw" | "reported" }
  /** A call, `by`, has thrown the error of a listener. */
  | { is: "escaped"; by: string }
  | { is: "decided"; ask: number; allow: boolean }
  | { is: "settle"; layer: string }
  /** A blocker has been taken away. */
  | { is: "unblocked" }
  | { is: "update"; stack: string; key: string; id?: string; v: number }
  | { is: "upsert"; stack: string; key: string; layer: string; v: number }
  /** Something that concerns only a layer that has left has changed a stack. */
  | { is: "ghost"; what: string }
  /** What a subscriber of `stack` sees, the first one or a `second` one beside it. */
  | { is: "see"; at: number; stack: string; view: View; second?: boolean }
  /** `now` is right after a call, `rest` once nothing is left to run, `end` the last one. */
  | { is: "now" | "rest" | "end"; at: number; views: Views }
  /** An `AppLayer` has opened `layer`. If it showed another one, it has let that one go. */
  | { is: "shows"; app: number; layer: string; exit: number }
  /** `isClosed`: it got `open={false}`, and has not just unmounted. */
  | { is: "lets go"; app: number; isClosed: boolean }
  | { is: "told"; app: number; answer: unknown };

export interface Broken {
  law: Law;
  why: string;
  /** About the group, for `children` and `turnedAway`: made after its parent had left, */
  isOrphan?: boolean;
  /** made while its parent waited, */
  isFromQueue?: boolean;
  /** and that parent has been taken out of the queue without ever being shown. */
  isDrained?: boolean;
  /** For `children`: all that stay were opened after the parent had gone. */
  isLate?: boolean;
  /** For `asked`: a close that a blocker of that layer made and left is still on its way. */
  isUnwaited?: boolean;
  /**
   * At the end, about a layer that waiting blockers hold: one of them waits for a close
   * that it made after an `await`,
   */
  isStuckLate?: boolean;
  /**
   * or for one of a layer that somebody else had begun to close, and whose own blockers
   * had not been asked yet.
   */
  isStuckEarly?: boolean;
}

interface Known {
  stack: string;
  isSeen?: boolean;
  exit: number;
  hasWaited: boolean;
  isMounted: boolean;
  isLeft: boolean;
  leftAt?: number;
  isSettledNow: boolean;
  isRefused: boolean;
  refusedAt: number;
  isRefusedSinceAlone: boolean;
  isDropped: boolean;
  isLate?: boolean;
  hasFailed?: boolean;
  /** The load it has asked for last, which it has to show the data of once it is active. */
  needs?: "cached" | "retried";
}
type Close = Extract<Fact, { is: "close" }> & {
  /** See `isStuckEarly`. */
  isEarly: boolean;
  swept: string[];
  since: number;
  /** `undefined` while its promise is not settled. */
  doneAt?: number;
  isDone: boolean;
  result?: boolean;
  /** A blocker has refused it. */
  refused?: string;
};
interface App {
  layer: string;
  /** When it last opened the layer. */
  since: number;
  isShowing: boolean;
  gaveUp: Set<string>;
  told: Set<string>;
  /**
   * Layers that it has let go while another one showed them. That counts from the next
   * rest, if one still does: in one render, the order of letting go can't be seen, and an
   * answer of the same tick comes first.
   */
  leaving: Set<string>;
  left: Set<string>;
}

/** What a history breaks, in the order in which it does. */
export function judge(facts: readonly Fact[]): Broken[] {
  const broken: Broken[] = [];
  let heldLate = new Set<string>();
  let heldEarly = new Set<string>();
  /** `on`: the layers that a broken rule is about. */
  const must = (
    law: Law,
    isKept: boolean,
    why: string,
    { on = [], ...about }: Omit<Broken, "law" | "why"> & { on?: string[] } = {},
  ) => {
    if (isKept) return;
    broken.push({
      law,
      why,
      ...(on.some((id) => heldLate.has(id)) && { isStuckLate: true }),
      ...(on.some((id) => heldEarly.has(id)) && { isStuckEarly: true }),
      ...about,
    });
  };

  const stacks = new Map<
    string,
    Extract<Fact, { is: "stack" }> & {
      isOrphan: boolean;
      isFromQueue: boolean;
    }
  >();
  let thrown = 0;
  let isUnblocked = false;
  const layers = new Map<string, Known>();
  const views: Views = {};
  const watched: Views = {};
  const watchedToo: Views = {};
  const loaded = new Map<unknown, { layer: string; key: string }>();
  const calls = new Map<
    number,
    { layer: string; since: number; settled?: { answer?: unknown } }
  >();
  /** `told`: when a caller was first given the failure, so that it is over for sure. */
  const failures = new Map<string, { layer: string; told?: number }>();
  const closes = new Map<number, Close>();
  /** Stack and key of the data that is kept, and since when. */
  const kept = new Map<string, number>();
  /** Layers with data that have left since the last rest, and what was opened since then. */
  let gone: { slot: string; at: number }[] = [];
  const reopened = new Set<string>();
  /** The `loadFn`s that have been called, and those that must not be. */
  const loading = new Set<number>();
  const spared = new Map<number, string>();
  let now = 0;
  const mustNotLoad = (load: number) =>
    must(
      "cached",
      !spared.has(load) || !loading.has(load),
      `${spared.get(load)} has called \`loadFn\`, although the data of its key is kept`,
    );
  /** A question is old once an `AppLayer` has shown its layer again, which can drop it. */
  const asks = new Map<
    number,
    { layer: string; isOpen: boolean; isOld?: boolean; blocker?: number }
  >();
  const apps = new Map<number, App>();
  /** The views of the last time somebody looked, so from before the call that is judged. */
  let looked: Views = {};
  let check: (() => void) | undefined;

  const layer = (id: string): Known => {
    let it = layers.get(id);
    if (!it) {
      it = {
        stack: "",
        exit: 0,
        hasWaited: false,
        isMounted: false,
        isLeft: false,
        isSettledNow: false,
        isRefused: false,
        refusedAt: 0,
        isRefusedSinceAlone: false,
        isDropped: false,
      };
      layers.set(id, it);
    }
    return it;
  };
  const all = (view: View | undefined) => [
    ...(view?.mounted ?? []),
    ...(view?.waiting ?? []),
  ];
  const find = (id: string) =>
    all(views[layers.get(id)?.stack ?? ""]).find((s) => s.id === id);
  /** On screen or waiting, and not leaving. */
  const isOpen = (id: string) => {
    const s = find(id);
    return s !== undefined && s.phase !== "dismissed";
  };
  const closesOf = (id: string) =>
    [...closes.values()].filter(
      (c) => c.layers.includes(id) || c.swept.includes(id),
    );
  const isShownBy = (id: string) =>
    [...apps.values()].some((a) => a.isShowing && a.layer === id);

  function see(stack: string, view: View, at: number) {
    const before = views[stack] ?? { mounted: [], waiting: [] };
    views[stack] = view;
    now = at;
    if (stacks.get(stack)?.keeps)
      for (const s of before.mounted)
        if (s.data !== undefined && !all(view).some((n) => n.id === s.id))
          gone.push({ slot: `${stack} ${s.key}`, at });
    for (const s of all(view)) {
      const it = layer(s.id);
      if (!it.isSeen)
        for (const c of closes.values())
          if (c.sweeps === stack && !c.isDone) c.swept.push(s.id);
      it.stack = stack;
      it.isSeen = true;
      if (s.data !== undefined) {
        const from = loaded.get(s.data);
        const isItsOwn =
          from?.layer === s.id ||
          (stacks.get(stack)?.keeps &&
            from?.key === s.key &&
            layers.get(from.layer)?.stack === stack);
        must(
          "cached",
          !!isItsOwn,
          `${s.id} shows ${String(s.data)}, which neither it nor the cache of its key can have`,
        );
      } else if (s.phase === "active" && it.needs) {
        must(it.needs, false, `${s.id} is active, and has not loaded its data`);
      }
      must("gone", !it.isLeft, `${s.id} is back after it has left`);
      must(
        "gone",
        it.leftAt === undefined || s.phase === "dismissed",
        `${s.id} was closed, and is ${s.phase} again`,
      );
      if (s.phase === "dismissed") {
        // Who has not answered yet may say no. A child goes with its parent.
        const isAsked = [...asks.values()].some(
          (a) => a.isOpen && !a.isOld && a.layer === s.id,
        );
        must(
          "refused",
          it.leftAt !== undefined ||
            !isAsked ||
            stacks.get(stack)?.parent !== undefined ||
            isTaken(s.id),
          `${s.id} has left while a blocker was still deciding about it`,
        );
        it.leftAt ??= at;
        // A failed load under `advance` is taken out, and nobody has closed it.
        must(
          "exiting",
          s.transition === "exiting" || it.isDropped,
          `${s.id} is leaving, and its transition is ${s.transition}`,
        );
      }
    }
    for (const s of all(before)) {
      if (all(view).some((n) => n.id === s.id)) continue;
      const it = layer(s.id);
      it.isLeft = true;
      const parent = stacks.get(stack)?.parent;
      // A child goes with its parent at once, so only the others have a time to keep.
      const isCut =
        it.isSettledNow ||
        it.isDropped ||
        parent !== undefined ||
        closesOf(s.id).some((c) => c.cancel);
      must(
        "exiting",
        it.leftAt === undefined || isCut || at - it.leftAt >= it.exit,
        `${s.id} was removed before its ${it.exit} ms were over`,
      );
    }
    for (const s of view.waiting) layer(s.id).hasWaited = true;
    for (const s of view.mounted) layer(s.id).isMounted = true;
    if (!stacks.get(stack)?.serial) return;

    const occupying = view.mounted.filter((s) => s.phase !== "dismissed");
    must(
      "serial",
      occupying.length <= 1,
      `${occupying.map((s) => s.id).join(" and ")} are both open in ${stack}`,
    );
    const stillWaits = (id: string) => view.waiting.some((s) => s.id === id);
    for (const s of view.mounted) {
      if (before.mounted.some((b) => b.id === s.id)) continue;
      const place = before.waiting.findIndex((b) => b.id === s.id);
      const ahead =
        place === -1 ? before.waiting : before.waiting.slice(0, place);
      must(
        "serial",
        !ahead.some((b) => stillWaits(b.id)),
        `${s.id} is shown before ${ahead[0]?.id}, which was opened first`,
      );
      must(
        "serial",
        place === -1 || !s.dismissing,
        `${s.id} comes in while its blockers still decide about it`,
      );
      must(
        "serial",
        place === -1 || view.mounted.length === 1,
        `${s.id} has waited, and comes in while another one is still there`,
      );
    }
  }

  /** What a broken rule of a child stack says about its group. */
  function group(stack: string) {
    const { parent, isOrphan, isFromQueue } = stacks.get(stack) ?? {};
    const isDrained =
      parent !== undefined &&
      !layer(parent).isMounted &&
      closesOf(parent).some((c) => c.drains);
    return { isOrphan, isFromQueue, isDrained };
  }

  /** `id` can have left although a blocker had refused. */
  function isTaken(id: string) {
    const parent = stacks.get(layer(id).stack)?.parent;
    return (
      layer(id).isDropped ||
      (parent !== undefined && !isOpen(parent)) ||
      closesOf(id).some((c) => c.force || c.cancel) ||
      // Who closes its own layer asks the others once more. They may say no to that one,
      // after they have said yes to the close that was asked first.
      closedByItsOwn(id).length > 0
    );
  }

  /** The closes of `id` that one of its own blockers has made. */
  function closedByItsOwn(id: string) {
    return closesOf(id).filter(
      (c) => c.from !== undefined && asks.get(c.from)?.layer === id,
    );
  }

  /**
   * The layers that waiting blockers hold, from a close that `isStart` picks: that of the
   * blocker, those that it closes, who waits together with them, and who waits behind.
   */
  function heldBy(isStart: (close: Close) => boolean) {
    const circle = [...closes.values()]
      .filter((c) => c.waits && !c.isDone)
      .map((c) => ({
        isStart: isStart(c),
        ids: [asks.get(c.from!)!.layer, ...c.layers, ...c.swept].filter(isOpen),
      }));
    const held = new Set(circle.flatMap((c) => (c.isStart ? c.ids : [])));
    for (let size = -1; size !== held.size;) {
      size = held.size;
      for (const { ids } of circle)
        if (ids.some((id) => held.has(id))) for (const id of ids) held.add(id);
    }
    for (const view of Object.values(views))
      if (all(view).some((s) => held.has(s.id)))
        for (const s of view.waiting) held.add(s.id);
    return held;
  }

  /** Whether somebody is closing `id`, and none of its blockers is being asked yet. */
  const isAboutToAsk = (id: string) =>
    closesOf(id).some((c) => !c.isDone && !c.force && !c.cancel) &&
    ![...asks.values()].some((a) => a.isOpen && a.layer === id);

  /** An answer that somebody gave to `id`, and that no blocker has refused. */
  function judgeAnswer(law: Law, id: string, answer: unknown, who: string) {
    const given = closesOf(id).filter((c) => !c.cancel && c.answer === answer);
    must(
      law,
      given.length > 0,
      `${who} got ${String(answer)} from ${id}, and nobody gave that answer`,
    );
    must(
      "refused",
      given.length === 0 || given.some((c) => c.result !== false),
      `${who} got ${String(answer)} from ${id}, and that close was refused`,
    );
  }

  function atRest() {
    must("reported", thrown <= 0, "a listener has thrown, and nobody is told");
    const none = { mounted: [], waiting: [] };
    for (const stack of stacks.keys()) {
      const now = JSON.stringify(views[stack] ?? none);
      for (const last of [watched, watchedToo])
        must(
          "watched",
          JSON.stringify(last[stack] ?? none) === now,
          `a subscriber of ${stack} has not heard of its last change`,
        );
    }
    // Once a layer has left, or its load has failed, its callers have heard of it.
    for (const [call, { layer: id, settled }] of calls) {
      const { parent } = stacks.get(layer(id).stack) ?? {};
      must(
        "turnedAway",
        !layer(id).isLate || !!settled,
        `call ${call} came after ${parent} had gone, and never ends`,
        group(layer(id).stack),
      );
      const phase = find(id)?.phase ?? "gone";
      must(
        "answered",
        !!settled || !["gone", "dismissed", "error"].includes(phase),
        `call ${call} for ${id} has no answer, and the layer is ${phase}`,
        { on: [id] },
      );
    }
    for (const [stack, { serial }] of stacks) {
      const { mounted, waiting } = views[stack] ?? none;
      const next = waiting[0];
      must(
        "shown",
        !serial || mounted.length > 0 || !next || next.dismissing,
        `${next?.id} waits in ${stack}, where nothing is open`,
        { on: next && [next.id] },
      );
    }
    for (const [id, { close, layers: aimed, swept, isDone }] of closes) {
      const isAsking = [...asks.values()].some(
        (a) =>
          a.isOpen &&
          (aimed.includes(a.layer) || swept.includes(a.layer)) &&
          isOpen(a.layer),
      );
      must(
        "over",
        isDone || isAsking,
        `close ${close} (number ${id}) still waits, and no blocker is being asked about a layer that is open`,
        { on: [...aimed, ...swept] },
      );
    }
    for (const c of closes.values())
      for (const id of c.result === true ? c.layers : [])
        must(
          "said",
          !isOpen(id),
          `dismiss() says true, and ${id} is still open`,
        );
    for (const c of closes.values())
      for (const id of c.force ? c.layers : [])
        must(
          "forced",
          !isOpen(id),
          `${id} was closed past its blockers, and is still open`,
        );
    for (const [id, it] of layers) {
      // Once a blocker is taken away, a later close may find nobody to ask, and so may a
      // `dismissAll` that was still on its way.
      const isAskedAgain =
        isUnblocked &&
        closesOf(id).some(
          (c) =>
            c.since > it.refusedAt ||
            (c.sweeps && (c.doneAt ?? Infinity) > it.refusedAt),
        );
      must(
        "refused",
        !it.isRefused || isTaken(id) || isAskedAgain || isOpen(id),
        `a blocker has refused for ${id}, and it is gone`,
      );
      it.isRefused = false;
    }
    for (const [stack, { parent }] of stacks) {
      const left = all(views[stack]).filter((s) => s.phase !== "dismissed");
      must(
        "children",
        parent === undefined || isOpen(parent) || left.length === 0,
        `${parent} has gone, and its child ${left[0]?.id} is still there`,
        { ...group(stack), isLate: left.every((s) => layer(s.id).isLate) },
      );
    }
    for (const [app, { layer: id, isShowing, gaveUp }] of apps) {
      const isWanted = closesOf(id).some((c) => !c.byApp && c.result !== false);
      must(
        "shared",
        !isShowing ||
          isOpen(id) ||
          isWanted ||
          gaveUp.has(id) ||
          layer(id).isDropped,
        `AppLayer ${app} shows ${id}, nobody has closed it, and it is gone`,
      );
      // `cancelAll` and a failed load are the ends that it is not told of.
      const isAnswered = closesOf(id).some(
        (c) => !c.byApp && !c.cancel && c.isDone && c.result !== false,
      );
      must(
        "answered",
        !isShowing ||
          isOpen(id) ||
          !isAnswered ||
          gaveUp.has(id) ||
          layer(id).hasFailed ||
          closesOf(id).some((c) => c.cancel),
        `AppLayer ${app} shows ${id}, which was answered, and it was not told`,
      );
    }
    const showing = [...apps].filter(([, a]) => a.isShowing);
    for (const [app, { layer: id, since }] of showing) {
      const isLast = showing.every(
        ([, other]) => other.layer !== id || other.since <= since,
      );
      must(
        "latest",
        !isLast || !isOpen(id) || find(id)!.v === app,
        `${id} shows the payload of AppLayer ${find(id)?.v}, and ${app} opened it last`,
      );
    }
    for (const id of new Set([...apps.values()].map((a) => a.layer))) {
      const isAsking = [...asks.values()].some(
        (a) => a.isOpen && a.layer === id,
      );
      must(
        "shared",
        isShownBy(id) ||
          !isOpen(id) ||
          isAsking ||
          layer(id).isRefusedSinceAlone,
        `no AppLayer shows ${id} any more, and it stays open without a question`,
      );
    }
  }

  function atEnd(last: Views) {
    for (const view of Object.values(last)) {
      for (const s of view.waiting)
        must(
          "shown",
          false,
          `${s.id} still waits, though everything was closed`,
          { on: [s.id] },
        );
      for (const s of view.mounted)
        must(
          s.phase === "dismissed" ? "exiting" : "refused",
          false,
          `${s.id} can't be closed, though every blocker agrees`,
          { on: [s.id] },
        );
    }
    for (const [id, it] of layers)
      must(
        "shown",
        !it.hasWaited || it.isMounted || closesOf(id).length > 0,
        `${id} has waited, was never shown, and nobody closed or cancelled it`,
        { on: [id] },
      );
    for (const [call, { layer: id, settled }] of calls) {
      must(
        "answered",
        !!settled,
        `call ${call} for ${id} never got an answer`,
        {
          on: [id],
        },
      );
      if (settled && "answer" in settled)
        judgeAnswer("answered", id, settled.answer, `call ${call}`);
    }
  }

  for (const [since, fact] of facts.entries()) {
    switch (fact.is) {
      case "stack": {
        const { parent } = fact;
        const isOrphan = parent !== undefined && !find(parent);
        const isFromQueue =
          parent !== undefined && find(parent)?.phase === "queued";
        stacks.set(fact.stack, { ...fact, isOrphan, isFromQueue });
        break;
      }
      case "unblocked": {
        isUnblocked = true;
        break;
      }
      case "threw": {
        thrown++;
        break;
      }
      case "reported": {
        thrown--;
        break;
      }
      case "loading": {
        loading.add(fact.load);
        mustNotLoad(fact.load);
        break;
      }
      case "call": {
        const isNew = ![...calls.values()].some((c) => c.layer === fact.layer);
        calls.set(fact.call, { layer: fact.layer, since });
        const it = layer(fact.layer);
        // Also for a layer that is turned away and never shows.
        it.stack ||= fact.stack;
        const { parent } = stacks.get(it.stack) ?? {};
        it.isLate ??= !!fact.isLate;
        must(
          "turnedAway",
          !it.isLate || !it.isSeen,
          `${fact.layer} is shown, although ${parent} had gone before it was opened`,
          group(it.stack),
        );
        it.exit ||= fact.exit;
        if (fact.loads) it.needs = it.hasFailed ? "retried" : "cached";
        const keeps = stacks.get(it.stack)?.keeps;
        if (isNew && keeps && fact.key) {
          const slot = `${it.stack} ${fact.key}`;
          const from = kept.get(slot);
          kept.delete(slot);
          reopened.add(slot);
          if (fact.isAlone && from !== undefined && now < from + keeps) {
            must(
              "cached",
              find(fact.layer)?.data !== undefined,
              `${fact.layer} is opened ${now - from} ms after a layer with its key has left, and has none of its data`,
            );
            if (fact.load !== undefined) {
              spared.set(fact.load, fact.layer);
              mustNotLoad(fact.load);
            }
          }
        }
        break;
      }
      case "settled": {
        const call = calls.get(fact.call)!;
        must("answered", !call.settled, `call ${fact.call} was answered twice`);
        call.settled = "error" in fact ? {} : { answer: fact.answer };
        const id = call.layer;
        const { parent } = stacks.get(layer(id).stack) ?? {};
        must(
          "turnedAway",
          !layer(id).isLate || fact.error === "cancelled: parentDismiss",
          `call ${fact.call} came after ${parent} had gone, and got ${fact.error ?? String(fact.answer)}`,
          group(layer(id).stack),
        );
        if (fact.error?.startsWith("cancelled"))
          must(
            "answered",
            closesOf(id).some((c) => c.cancel) ||
              (parent !== undefined && !isOpen(parent)),
            `call ${fact.call} for ${id} was cancelled, and nobody cancelled it`,
          );
        else if (fact.error) {
          const failure = failures.get(fact.error);
          must(
            "answered",
            failure?.layer === id,
            `call ${fact.call} for ${id} failed with ${fact.error}`,
          );
          must(
            "retried",
            failure?.told === undefined || failure.told > call.since,
            `call ${fact.call} for ${id} got ${fact.error}, which another caller had before the call`,
          );
          if (failure) failure.told ??= since;
        }
        break;
      }
      case "failed": {
        failures.set(fact.error, { layer: fact.layer });
        const it = layer(fact.layer);
        it.hasFailed = true;
        it.needs = undefined;
        it.isDropped ||= !!stacks.get(it.stack)?.advances;
        break;
      }
      case "loaded": {
        loaded.set(fact.data, fact);
        break;
      }
      case "close": {
        const isEarly =
          fact.from !== undefined && fact.layers.some(isAboutToAsk);
        const close = { ...fact, since, swept: [], isDone: false, isEarly };
        closes.set(fact.close, close);
        break;
      }
      case "done": {
        const close = closes.get(fact.close)!;
        close.isDone = true;
        close.doneAt = since;
        close.result = fact.result;
        must(
          "refused",
          !close.refused || fact.result !== true || isTaken(close.refused),
          `a blocker has refused for ${close.refused}, and dismiss() says true`,
        );
        break;
      }
      case "asked": {
        must(
          "over",
          !fact.isGone,
          `a blocker was asked about ${fact.layer}, which has left`,
        );
        // A blocker that closes its own layer has the others asked while it is asked, but
        // is not asked a second time itself.
        const isItsOwn = closedByItsOwn(fact.layer).some((c) => {
          const closing = asks.get(c.from!)!;
          return closing.isOpen && closing.blocker !== fact.blocker;
        });
        must(
          "asked",
          isItsOwn ||
            ![...asks.values()].some(
              (a) =>
                a.isOpen &&
                !a.isOld &&
                a.layer === fact.layer &&
                isOpen(a.layer),
            ),
          `a blocker is asked about ${fact.layer} while one is already being asked`,
          {
            isUnwaited: closedByItsOwn(fact.layer).some(
              (c) => !c.waits && !c.isDone,
            ),
          },
        );
        const { layer: about, blocker } = fact;
        asks.set(fact.ask, { layer: about, blocker, isOpen: true });
        // Whoever asks again may get another answer.
        layer(fact.layer).isRefused = false;
        break;
      }
      case "decided": {
        const ask = asks.get(fact.ask)!;
        ask.isOpen = false;
        if (!fact.allow && isOpen(ask.layer)) {
          layer(ask.layer).isRefused = !ask.isOld;
          layer(ask.layer).refusedAt = since;
          layer(ask.layer).isRefusedSinceAlone = true;
          // Every `dismiss` that waits for this question has to say `false`.
          if (!ask.isOld)
            for (const c of closesOf(ask.layer))
              if (!c.isDone && !c.force && !c.cancel && !c.byApp)
                c.refused = ask.layer;
        }
        break;
      }
      case "settle": {
        const s = find(fact.layer);
        if (s?.phase === "dismissed") layer(fact.layer).isSettledNow = true;
        break;
      }
      case "update": {
        const { stack, key, id, v } = fact;
        const view = looked[stack] ?? { mounted: [], waiting: [] };
        check = () => {
          const mounted = view.mounted.filter((s) => s.key === key);
          const target = id
            ? all(view).find((s) => s.id === id && s.phase !== "dismissed")
            : mounted.length > 0
              ? mounted.findLast((s) => s.phase !== "dismissed")
              : view.waiting.findLast((s) => s.key === key);
          for (const s of all(views[stack])) {
            const old = all(view).find((b) => b.id === s.id);
            const want = s.id === target?.id ? v : old?.v;
            must(
              "reached",
              s.v === want,
              `an update${id ? ` of ${id}` : ""} to ${v} left ${s.id} at ${s.v}, not ${want}`,
            );
          }
        };
        break;
      }
      case "upsert": {
        const { stack, key, layer: id, v } = fact;
        const view = looked[stack];
        check = () => {
          const s = all(views[stack]).find((n) => n.id === id);
          // A layer of a parent that has gone may be turned away.
          must(
            "reached",
            !!layer(id).isLate ||
              (s !== undefined && s.phase !== "dismissed" && s.v === v),
            `upsert of ${v} returned ${id}, which ${s ? `is ${s.phase} with ${s.v}` : "is gone"}`,
          );
          const isLeaving =
            ![...asks.values()].some((a) => a.layer === id) &&
            closesOf(id).some(
              (c) =>
                !c.isDone && !c.cancel && !c.sweeps && c.layers.length === 1,
            );
          must(
            "reached",
            !isLeaving,
            `upsert of ${v} returned ${id}, which was already leaving`,
          );
          const open = all(view).filter(
            (b) =>
              b.key === key &&
              b.phase !== "dismissed" &&
              !closesOf(b.id).some((c) => !c.isDone),
          );
          must(
            "reached",
            open.length === 0 || all(view).some((b) => b.id === id),
            `upsert put ${id} beside ${open[0]?.id} instead of reusing it`,
          );
        };
        break;
      }
      case "escaped": {
        // What it was about to be judged for did not happen.
        check = undefined;
        must(
          "answered",
          false,
          `\`${fact.by}\` threw the error of a listener, so its caller has no answer to wait for`,
        );
        break;
      }
      case "ghost": {
        must("gone", false, fact.what);
        break;
      }
      case "see": {
        if (fact.second) watchedToo[fact.stack] = fact.view;
        else {
          watched[fact.stack] = fact.view;
          see(fact.stack, fact.view, fact.at);
        }
        break;
      }
      case "now":
      case "rest":
      case "end": {
        for (const [stack, view] of Object.entries(fact.views))
          see(stack, view, fact.at);
        looked = { ...views };
        if (fact.is === "end") {
          // `dismissAll` comes to all but its first layer only after an `await`.
          heldLate = heldBy(
            (c) =>
              !!c.isAfterAwait ||
              (c.sweeps !== undefined && c.layers.length + c.swept.length > 1),
          );
          heldEarly = heldBy((c) => c.isEarly);
        }
        if (fact.is === "now") {
          check?.();
          check = undefined;
        } else {
          atRest();
          // Only now is it sure whether a layer left before or after a call of its key.
          for (const { slot, at } of gone)
            if (reopened.has(slot)) kept.delete(slot);
            else kept.set(slot, at);
          gone = [];
          reopened.clear();
          for (const app of apps.values()) {
            for (const id of app.leaving) if (isShownBy(id)) app.left.add(id);
            app.leaving.clear();
          }
          if (fact.is === "end") atEnd(fact.views);
        }
        break;
      }
      case "shows": {
        layer(fact.layer).exit ||= fact.exit;
        const old = apps.get(fact.app);
        if (old?.isShowing && old.layer !== fact.layer) {
          // Another one, as when StrictMode mounts twice: nothing said so from outside.
          closes.set(-since, {
            is: "close",
            close: -since,
            layers: [old.layer],
            byApp: true,
            isEarly: false,
            since,
            swept: [],
            isDone: true,
          });
          old.isShowing = false;
          if (!isShownBy(old.layer))
            layer(old.layer).isRefusedSinceAlone = false;
        }
        const app = old ?? {
          since,
          layer: fact.layer,
          isShowing: true,
          gaveUp: new Set<string>(),
          told: new Set<string>(),
          leaving: new Set<string>(),
          left: new Set<string>(),
        };
        app.layer = fact.layer;
        app.leaving.delete(fact.layer);
        app.left.delete(fact.layer);
        app.since = since;
        app.isShowing = true;
        apps.set(fact.app, app);
        for (const ask of asks.values())
          if (ask.layer === fact.layer) ask.isOld = true;
        break;
      }
      case "lets go": {
        const app = apps.get(fact.app);
        if (!app) break;
        app.isShowing = false;
        if (fact.isClosed) app.gaveUp.add(app.layer);
        if (isShownBy(app.layer)) app.leaving.add(app.layer);
        else layer(app.layer).isRefusedSinceAlone = false;
        break;
      }
      case "told": {
        const app = apps.get(fact.app)!;
        must(
          "answered",
          !app.told.has(app.layer),
          `AppLayer ${fact.app} was told twice about ${app.layer}`,
        );
        must(
          "silent",
          !app.left.has(app.layer),
          `AppLayer ${fact.app} has let ${app.layer} go to another one, and is told about it`,
        );
        app.told.add(app.layer);
        app.isShowing = false;
        judgeAnswer("shared", app.layer, fact.answer, `AppLayer ${fact.app}`);
        break;
      }
    }
  }
  return broken;
}

/** What a test prints: the rule, the words that promise it, and how to run the history again. */
export function report(
  { law, why }: Broken,
  history: { setup: unknown; actions: unknown[] },
  command: string,
  facts?: readonly Fact[],
): Error {
  const [words, place] = LAWS[law];
  return new Error(
    [
      `The rule "${law}" is broken: ${why}.`,
      `${place} promises: ${words}`,
      `Setup    ${JSON.stringify(history.setup)}`,
      ...history.actions.map((a, i) => `Action ${i + 1} ${JSON.stringify(a)}`),
      `Run it again, with all that happens: LAWS_HISTORY='${JSON.stringify(history)}' ${command}`,
      ...(facts ?? []).map((fact) => JSON.stringify(fact)),
    ].join("\n"),
  );
}
