/** What the object shows in each chapter of its story, and from where you see it. */
import { HOME } from "./layout";
import type { Point, View } from "./layout";
import type { Stand } from "./model";

export interface Stop {
  stand: Stand;
  view: View;
}

const mix = (from: number, to: number, share: number) =>
  from + (to - from) * share;
const mixPoint = (from: Point, to: Point, share: number): Point => [
  mix(from[0], to[0], share),
  mix(from[1], to[1], share),
  mix(from[2], to[2], share),
];

/** A loft as in a theatre: nothing is written on what hangs there. */
const theatre = (hangs: Stand["hangs"], more: Partial<Stand> = {}): Stand => ({
  hangs,
  percent: 100,
  words: false,
  ...more,
});
/** From the side (`turn`), from above (`rise`), so many degrees high. */
const look = (at: Point, turn: number, rise: number, fov: number): View => ({
  eye: [
    at[0] + 150 * Math.cos(rise) * Math.sin(turn),
    at[1] + 150 * Math.sin(rise),
    at[2] + 150 * Math.cos(rise) * Math.cos(turn),
  ],
  at,
  fov,
});

/** The four of the home page, all in sight. */
const ours: Stand = {
  hangs: ["down", "down", "down", "ready"],
  percent: 35,
};
/** The first and the last view. There is a picture of it, see `Story.astro`. */
const START: View = { ...HOME, fov: 18.9 };

export const TOUR = {
  start: { stand: ours, view: START },
  fire: {
    stand: theatre(["down", "down", "down", "ready"], { hasWeights: false }),
    view: look([0, 15, 0], -0.45, 0.12, 16.5),
  },
  water: {
    stand: theatre(["up", "down", "ready", "up"], { hasWeights: false }),
    view: look([2, 20, 0], 0.15, 0.06, 15.5),
  },
  weight: {
    stand: theatre(["up", "up", "down", "up"]),
    view: look([3, 18, 0], 0.5, 0.16, 15.5),
  },
  roof: {
    stand: theatre(["up", "up", "up", "up"]),
    view: look([0, 24, 0], 0.3, -0.06, 15),
  },
  nicety: {
    stand: theatre(["up", "down", "up", "up"]),
    view: look([-5, 18, 0], -0.25, 0.14, 15.5),
  },
  gang: {
    stand: theatre(["ready", "down", "up", "up"]),
    view: look([0, 16, 0], 0.6, 0.24, 16.5),
  },
  sailors: {
    stand: theatre(["down", "up", "ready", "up"]),
    view: look([-10, 30, 0], 0.55, 0.2, 9.5),
  },
  ours: {
    stand: ours,
    view: look([0, 8, 4], 0.35, 0.3, 11.5),
  },
  end: { stand: ours, view: START },
} as const satisfies Record<string, Stop>;
export type Chapter = keyof typeof TOUR;

/** Where the camera is between two chapters. */
export const between = (from: View, to: View, share: number): View => ({
  eye: mixPoint(from.eye, to.eye, share),
  at: mixPoint(from.at, to.at, share),
  fov: mix(from.fov, to.fov, share),
});

/** The room for the object, in shares of the window: beside the text, or above it. */
export const ROOMS = {
  /** What a view was made for: this many times as wide as it is high. */
  aspect: 1.3,
  wide: { width: 0.57, height: 0.92, x: 0.667, y: 0.52 },
  narrow: { width: 1, height: 0.42, x: 0.5, y: 0.37 },
} as const;

/** From this width on, the text stands beside the object. It is 68rem in the styles. */
export const BESIDE = 1089;

/** The same view for a window of any shape. `shift` is a share of the window. */
export const fitTo = (
  view: View,
  width: number,
  height: number,
): { view: View; shift: { x: number; y: number } } => {
  const room = width >= BESIDE ? ROOMS.wide : ROOMS.narrow;
  const aspect = (room.width * width) / (room.height * height);
  const scale = Math.max(ROOMS.aspect / aspect, 1);
  const whole = (Math.tan((view.fov * Math.PI) / 360) * scale) / room.height;
  return {
    view: { ...view, fov: (Math.atan(whole) * 360) / Math.PI },
    shift: { x: room.x - 0.5, y: room.y - 0.5 },
  };
};
