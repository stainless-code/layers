/**
 * Where the object lies on the page. The picture and the canvas fill the same box, and the
 * camera stands still in front of it, so one can take the place of the other unseen.
 */
export type Point = readonly [x: number, y: number, z: number];

export interface View {
  eye: Point;
  at: Point;
  /** Height of what the camera sees, in degrees. */
  fov: number;
}

/** The size of the frame in its own units. Your page is at height 0. */
export const SIZE = {
  /** From the middle to a post, and to the end of an arm. */
  half: 13.5,
  arm: 26,
  /** Under the beam, and the top of the wheels. */
  top: 34.5,
  wheels: 38.4,
  deck: 1.9,
  floor: -2.25,
  back: -5.2,
  front: 10.4,
  post: 4.1,
  /** Where the guides of the weights end. */
  guide: 12.4,
  loft: 23.6,
} as const;

/** What a view was made for: this many times as wide as it is high. */
export const ASPECT = 1.34;

/** From the right, a little above. */
const AWAY = 150;
const TURN = 0.4;
const RISE = 0.2;
const AT: Point = [0, 16.6, 0];
export const HOME: View = {
  eye: [
    AWAY * Math.cos(RISE) * Math.sin(TURN),
    AT[1] + AWAY * Math.sin(RISE),
    AWAY * Math.cos(RISE) * Math.cos(TURN),
  ],
  at: AT,
  fov: 17.2,
};

const minus = (a: Point, b: Point): Point => [
  a[0] - b[0],
  a[1] - b[1],
  a[2] - b[2],
];
const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Point, b: Point): Point => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Point): Point => {
  const length = Math.hypot(...a);
  return [a[0] / length, a[1] / length, a[2] / length];
};

/** Where a point of the object is in the box: 0, 0 is its top left corner, 1, 1 the other. */
export const project = (
  { eye, at, fov }: View,
  aspect: number,
  point: Point,
): { x: number; y: number } => {
  const ahead = unit(minus(at, eye));
  const right = unit(cross(ahead, [0, 1, 0]));
  const up = cross(right, ahead);
  const from = minus(point, eye);
  const half = dot(from, ahead) * Math.tan((fov * Math.PI) / 360);
  return {
    x: 0.5 + dot(from, right) / half / aspect / 2,
    y: 0.5 - dot(from, up) / half / 2,
  };
};

const along = (from: Point, to: Point, count = 12): Point[] =>
  Array.from({ length: count + 1 }, (_, step): Point => {
    const share = step / count;
    return [
      from[0] + (to[0] - from[0]) * share,
      from[1] + (to[1] - from[1]) * share,
      from[2] + (to[2] - from[2]) * share,
    ];
  });

const { half, arm, top, wheels, floor, back, front, post, guide } = SIZE;
/** The page at the foot with the posts on it. */
export const FOOT: readonly Point[] = [
  ...along([-half - 1.3, floor, front], [half + 1.3, floor, front], 24),
  ...along([half + 1.3, floor, front], [half + 1.3, floor, back]),
  ...along([-half - 1.3, 0, front], [-half - 1.3, 0, back]),
  ...along([-half, 0, post], [-half, top, post], 24),
  ...along([half, 0, -post], [half, top, -post], 24),
];
/** The beam with its wheels, and the weights on its arms in every place. */
export const ARMS: readonly Point[] = [
  ...along([-arm, top, post], [arm, top, post], 30),
  ...along([-arm + 2, wheels, 2], [arm - 2, wheels, 2], 20),
  ...[-1, 1].flatMap((side) => [
    ...along([side * (arm - 0.7), top, 2], [side * (arm - 0.7), guide, 2], 20),
    ...along([side * 17, top, -2], [side * 17, guide, -2], 20),
    ...along([side * 17, guide, -2], [side * (arm - 0.7), guide, 2], 6),
  ]),
];

const reach = (points: readonly Point[]) => {
  const places = points.map((point) => project(HOME, ASPECT, point));
  const xs = places.map(({ x }) => x);
  const ys = places.map(({ y }) => y);
  return {
    left: Math.min(...xs),
    right: Math.max(...xs),
    top: Math.min(...ys),
    bottom: Math.max(...ys),
  };
};
/** Shares of the box, for the styles of the home page. */
export const EDGES = { foot: reach(FOOT), arms: reach(ARMS) };
